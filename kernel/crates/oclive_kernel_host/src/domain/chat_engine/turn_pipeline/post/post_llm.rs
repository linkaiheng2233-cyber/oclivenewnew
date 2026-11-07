//! Post-LLM orchestration: emotion policy, persistence, and response assembly.

use std::sync::Arc;
use std::time::Instant;

use super::super::super::emotion_to_dto;
use super::super::super::scene::movement_ui_flags;
use super::super::super::turn_context::TurnContext;
use super::super::super::turn_error::TurnResult;
use super::super::persistence::{
    append_turn_to_chat_storage, persist_atomic_movement_portrait,
    persist_non_profile_personality_delta, resolve_visual_state_for_role, ChatAppendIds,
    PostPersistOutcome, PostTurnPolicy,
};
use super::super::pre::{
    build_complex_emotion_turn_input, MainLlmOutput, MiddleOutput, PreLlmOutput, STAGES,
};
use super::super::TurnMode;
use crate::domain::chat_engine::chat_stage::ChatStage;
use crate::domain::complex_emotion::{ComplexEmotionOutput, FAST_INTENSITY_SOURCE};
use crate::domain::complex_emotion_store::{
    role_complex_emotion_backend, RoleComplexEmotionBackend,
};
use crate::domain::emo_marker::{dominant_emotion_from_labels, truncate_narrative_hint, EmoMarker};
use crate::domain::host_profile::bench_telemetry_enabled;
use crate::domain::policy::PolicyContext;
use crate::domain::reply_mode::{effective_reply_mode, present_reply};
use crate::domain::reply_post_processor::resolve_reply_post_processor;
use crate::domain::slot_runner::SlotRunner;
use crate::domain::turn_thinking::{
    effective_turn_thinking_policy, update_turn_thinking_runtime_state,
};
use crate::models::dto::{
    AdultBeatDto, DisplayMetricsDto, ReplyPresentationDto, SendMessageResponse,
};
use crate::models::{Emotion, Event, PersonalitySource, Role};
use oclive_kernel_contracts::reply_post_processor::PostProcessInput;

/// Artifacts produced during post-LLM orchestration, passed to response assembly.
pub(super) struct TurnArtifacts<'a> {
    pub middle: &'a MiddleOutput,
    pub pre: &'a PreLlmOutput,
    pub llm: &'a MainLlmOutput,
    pub policy: &'a PostTurnPolicy,
    pub persist: &'a PostPersistOutcome,
    pub chat_ids: &'a ChatAppendIds,
}

/// Context for assembling the final [`SendMessageResponse`] after post-LLM work.
pub(super) struct PostLlmCtx<'a> {
    pub mode: TurnMode,
    pub immersive: bool,
    pub scene_id: &'a str,
    pub role: &'a Role,
    pub user_message: &'a str,
    pub display_reply: String,
    pub adult_beat: Option<AdultBeatDto>,
    pub raw_reply: Option<String>,
    pub reply_presentation: Option<ReplyPresentationDto>,
    pub dual_core_degraded: bool,
    pub distro_visual_mode: Option<&'a str>,
    pub movement: bool,
    /// Whether the previewed relation/personality delta was committed to durable user state.
    pub effects_persisted: bool,
    pub artifacts: TurnArtifacts<'a>,
}

fn resolve_bot_emotion(
    emo_dominant: Option<Emotion>,
    previous_emotion: Option<&str>,
    emotion_source: &str,
    preserve_previous: bool,
) -> Emotion {
    if let Some(dominant) = emo_dominant {
        return dominant;
    }

    // A generated fallback does not provide reliable new affect. Preserve the
    // last persisted state even when this would otherwise be a fast turn.
    if preserve_previous {
        return previous_emotion
            .and_then(|value| value.parse().ok())
            .unwrap_or(Emotion::Neutral);
    }

    // Fast turns intentionally skip the Deep complex-emotion slot. When the
    // main LLM also omits [EMO], carrying the previous value forward would
    // latch a transient expression indefinitely. Decay the coarse chat
    // emotion to neutral; the portrait director can still choose a richer
    // catalog expression from the actual reply and turn context.
    if emotion_source == FAST_INTENSITY_SOURCE {
        return Emotion::Neutral;
    }

    // A degraded Deep turn is different: preserving the previous emotion is
    // safer than inventing a new state when the configured analyzer failed.
    previous_emotion
        .and_then(|value| value.parse().ok())
        .unwrap_or(Emotion::Neutral)
}

#[allow(clippy::too_many_arguments)]
async fn analyze_bot_emotion_and_policy(
    state: &crate::state::AppState,
    scene_id: &str,
    srid: &str,
    user_message: &str,
    reply: &str,
    pre: &PreLlmOutput,
    middle: &MiddleOutput,
    snapshot_emotion: Option<String>,
    emo_dominant: Option<Emotion>,
    emotion_source: &str,
    preserve_previous: bool,
) -> TurnResult<PostTurnPolicy> {
    let policies = state.policies_for_scene(Some(scene_id));
    let previous_emotion = if emo_dominant.is_none()
        && (preserve_previous || emotion_source != FAST_INTENSITY_SOURCE)
    {
        let previous_emotion = if let Some(emotion) = snapshot_emotion {
            Some(emotion)
        } else {
            STAGES
                .stage(
                    ChatStage::GetCurrentEmotion,
                    state.db_manager.get_current_emotion(srid),
                )
                .await?
        };
        previous_emotion
    } else {
        None
    };
    // The main LLM's [EMO] marker is authoritative. Otherwise fast turns
    // decay to neutral while degraded Deep turns keep their previous state.
    let bot_emotion = resolve_bot_emotion(
        emo_dominant,
        previous_emotion.as_deref(),
        emotion_source,
        preserve_previous,
    );
    let bot_emotion_str = bot_emotion.to_string();
    let event = Event {
        event_type: middle.ai_event_type,
        user_emotion: pre.hints.user_emotion_str.clone(),
        bot_emotion: bot_emotion_str.clone(),
    };
    let policy_ctx = PolicyContext {
        role_id: srid,
        user_message,
        reply,
        event: &event,
        event_confidence: middle.ai_event_confidence,
    };
    let memory_line = if let Some(teaching) = &middle.user_fact_teaching {
        teaching.memory_line().to_owned()
    } else {
        policies.memory.build_memory_entry(&policy_ctx)
    };
    let memory_importance = if policies.memory.should_persist(&policy_ctx) {
        policies.memory.importance(&policy_ctx)
    } else {
        0.0
    };
    let memory_importance = middle.turn_thinking.memory_importance_after_policy(
        &state.host_profile,
        &middle.ai_event_type,
        memory_importance,
    );
    let mut recent_events = Vec::with_capacity(pre.memory.recent_events_for_event.len() + 1);
    recent_events.push(event.clone());
    recent_events.extend(pre.memory.recent_events_for_event.iter().cloned());
    Ok(PostTurnPolicy {
        portrait_emotion_str: bot_emotion_str.clone(),
        portrait_intensity: None,
        bot_emotion,
        bot_emotion_str,
        event,
        memory_line,
        memory_importance,
        recent_events,
    })
}

#[allow(clippy::too_many_arguments)]
fn spawn_profile_evolution_after_llm(
    state: &crate::state::AppState,
    primary_llm: Arc<dyn crate::domain::ports::LlmClient>,
    role_arc: Arc<Role>,
    srid: &str,
    path_label: &str,
    pre: &PreLlmOutput,
    middle: &MiddleOutput,
    user_message: &str,
    reply: &str,
) {
    if role_arc.evolution_config.personality_source != PersonalitySource::Profile {
        return;
    }
    let turn_index = state.session_cache.increment_profile_evolution_turn(srid);
    let interval_n = crate::domain::turn_thinking::effective_deep_profile_update_interval(
        state.host_profile.as_ref(),
        role_arc.as_ref(),
    );
    let applies_full = middle
        .turn_thinking
        .applies_full_persistence(state.host_profile.as_ref(), &middle.ai_event_type);
    let radar_pending = state.session_cache.radar_deep_pending(srid);
    if !crate::domain::turn_thinking::should_run_deep_profile_update(
        applies_full,
        turn_index,
        interval_n,
        radar_pending,
    ) {
        return;
    }
    if radar_pending {
        state.session_cache.clear_radar_deep_pending(srid);
    }
    let impact_scaled = (middle.ai_impact_factor_final * pre.memory.event_runtime).clamp(-1.0, 1.0);
    crate::state::profile_evolution::spawn_mutable_profile_evolution(
        state,
        primary_llm,
        role_arc,
        srid.to_string(),
        path_label.to_string(),
        pre.memory.ollama_model.clone(),
        user_message.to_string(),
        reply.to_string(),
        pre.hints.user_emotion_str.clone(),
        middle.ai_event_type,
        impact_scaled,
    );
}

fn assemble_send_message_response(ctx: &PostLlmCtx<'_>) -> SendMessageResponse {
    use crate::models::dto::{DetectedEventDto, PresenceMode, API_VERSION, SCHEMA_VERSION};

    let PostLlmCtx {
        mode,
        immersive,
        scene_id,
        role,
        user_message,
        display_reply,
        adult_beat,
        raw_reply,
        reply_presentation,
        dual_core_degraded,
        distro_visual_mode,
        movement,
        effects_persisted,
        artifacts,
    } = ctx;
    let middle = artifacts.middle;
    let pre = artifacts.pre;
    let llm = artifacts.llm;
    let policy = artifacts.policy;
    let persist = artifacts.persist;
    let chat_ids = artifacts.chat_ids;
    let reply = display_reply.clone();

    let (mut offer_destination_picker, mut offer_together_travel) =
        movement_ui_flags(*movement, user_message);
    if matches!(mode, TurnMode::CoPresent) && !immersive {
        offer_destination_picker = false;
        offer_together_travel = false;
    }
    let (presence_mode, events) = match mode {
        TurnMode::CoPresent => (
            PresenceMode::CoPresent,
            vec![DetectedEventDto {
                event_type: policy.event.event_type.as_ref().to_string(),
                confidence: middle.ai_event_confidence,
            }],
        ),
        TurnMode::RemoteLife => (PresenceMode::RemoteLife, vec![]),
    };
    let relation_summary = if *effects_persisted {
        middle.relation_after.as_str()
    } else {
        pre.relation.relation_before.as_str()
    };
    let favorability_delta = if *effects_persisted {
        middle.favor_delta as f32
    } else {
        0.0
    };
    let traits = if *effects_persisted {
        middle.personality.to_vec7()
    } else {
        pre.memory.personality.to_vec7()
    };
    SendMessageResponse {
        api_version: API_VERSION,
        schema: SCHEMA_VERSION,
        presence_mode,
        display_metrics: Some(DisplayMetricsDto {
            favor: persist.favor_current,
            relation_summary: relation_summary.to_string(),
            traits,
        }),
        relation_state: relation_summary.to_string(),
        reply,
        adult_beat: adult_beat.clone(),
        emotion: emotion_to_dto(&pre.hints.emotion_result),
        bot_emotion: policy.bot_emotion_str.clone(),
        portrait_emotion: persist.portrait_emotion_str.clone(),
        visual_state_id: persist.visual_state_id.clone(),
        performance_directive: persist.visual_state_id.as_deref().and_then(|id| {
            crate::domain::visual_presentation::materialize_directive_gated(
                role,
                id,
                *distro_visual_mode,
            )
        }),
        favorability_delta,
        favorability_current: persist.favor_current as f32,
        events,
        scene_id: scene_id.to_string(),
        offer_destination_picker,
        offer_together_travel,
        reply_is_fallback: llm.main_llm_fallback,
        reply_stopped: false,
        llm_fallback_reason: llm.llm_fallback_reason.clone(),
        knowledge_chunks_in_prompt: middle.knowledge_chunk_count,
        timestamp: chrono::Utc::now().timestamp_millis(),
        user_message_id: chat_ids.user_message_id.clone(),
        assistant_message_id: chat_ids.assistant_message_id.clone(),
        user_message_timestamp: chat_ids.user_message_timestamp.clone(),
        assistant_message_timestamp: chat_ids.assistant_message_timestamp.clone(),
        chat_persist_failed: chat_ids.chat_persist_failed,
        chat_persist_error: chat_ids.chat_persist_error.clone(),
        dual_core_degraded: (*dual_core_degraded).then_some(true),
        raw_reply: raw_reply.clone(),
        reply_presentation: reply_presentation.clone(),
        llm_prompt_eval_ms: if bench_telemetry_enabled() {
            llm.llm_prompt_eval_ms
        } else {
            None
        },
    }
}

#[allow(clippy::too_many_arguments)]
fn apply_reply_post_processor(
    state: &crate::state::AppState,
    role: &Role,
    mrid: &str,
    scene_id: &str,
    srid: &str,
    user_message: &str,
    reply: &str,
    include_raw_reply: bool,
) -> (String, Option<String>) {
    let raw_reply_before = reply.to_string();
    let processor = resolve_reply_post_processor(state, role);
    let display_reply = match processor.process_reply(PostProcessInput {
        raw_reply: reply,
        user_message,
        role_id: mrid,
        scene_id,
        srid,
        locale: "zh",
    }) {
        Ok(out) => out.display_reply,
        Err(e) => {
            tracing::warn!(
                target: "oclive_reply_post_processor",
                role_id = %mrid,
                error = %e,
                "reply post-processor failed; using raw reply"
            );
            raw_reply_before.clone()
        }
    };
    let raw_reply =
        (include_raw_reply && display_reply != raw_reply_before).then_some(raw_reply_before);
    (display_reply, raw_reply)
}

/// Effective complex emotion output for this turn.
///
/// Priority (B M1 slice 1 + v1.8):
/// 1. Parsed `[EMO]` marker from the main LLM reply (authoritative).
/// 2. Fast / distro-skip turns keep the deterministic keyword intensity.
/// 3. Explicit remote/directory backends run the plugin chain on degradation.
/// 4. builtin / none / absent backends keep the previous state (no hint write).
async fn resolve_effective_complex_emotion(
    ctx: &TurnContext<'_>,
    mode: TurnMode,
    pre: &PreLlmOutput,
    middle: &MiddleOutput,
    emo_marker: Option<&EmoMarker>,
) -> TurnResult<ComplexEmotionOutput> {
    if !matches!(mode, TurnMode::CoPresent) {
        return Ok(middle.complex_emotion_out.clone());
    }
    if let Some(marker) = emo_marker {
        return Ok(marker.to_complex_emotion_output());
    }
    if middle.complex_emotion_out.source == FAST_INTENSITY_SOURCE {
        return Ok(middle.complex_emotion_out.clone());
    }
    if matches!(
        role_complex_emotion_backend(ctx.session_config.slot_registry.as_ref()),
        RoleComplexEmotionBackend::Plugin
    ) {
        let input = build_complex_emotion_turn_input(
            ctx.mrid,
            ctx.scene_id,
            ctx.req.user_message.as_str(),
            &pre.hints.emotion_result,
            pre.hints.prev_stored_narrative_hint.clone(),
            &pre.memory.recent_turns,
        );
        return STAGES
            .stage(ChatStage::ComplexEmotionResolveTurn, async {
                SlotRunner::resolve_complex_emotion(&ctx.pl, &input)
            })
            .await;
    }
    Ok(ComplexEmotionOutput {
        source: crate::domain::emo_marker::DEGRADED_KEEP_SOURCE.to_string(),
        narrative_hint: String::new(),
        labels: vec![],
        pattern: None,
        confidence: 0.0,
        intensity: 0.0,
        dissonance_score: 0.0,
        degraded_to_builtin: false,
        extension: None,
    })
}

pub(crate) async fn post_llm(
    ctx: &TurnContext<'_>,
    mode: TurnMode,
    path_label: &str,
    pre: &PreLlmOutput,
    middle: &MiddleOutput,
    llm: &MainLlmOutput,
    pre_main_llm_ms: u64,
) -> TurnResult<SendMessageResponse> {
    let state = ctx.state;
    let role = ctx.role;
    let scene_id = ctx.scene_id;
    let scenes = std::sync::Arc::clone(&ctx.scenes);
    let mrid = ctx.mrid;
    let srid = ctx.srid;
    let t0 = ctx.t0;
    let preflight_ms = ctx.preflight_ms;
    let immersive = ctx.immersive;
    let pl = &ctx.pl;
    let user_message = ctx.req.user_message.as_str();
    let primary_llm = SlotRunner::primary_llm(pl);

    let t_post_llm = Instant::now();
    let reply = llm.reply.clone();
    let parsed_reply = crate::domain::emo_marker::parse_reply(&reply);
    let clean_reply = parsed_reply.reply;
    let emo_marker = parsed_reply.emotion;
    let mut effective_complex_emotion =
        resolve_effective_complex_emotion(ctx, mode, pre, middle, emo_marker.as_ref()).await?;
    effective_complex_emotion.narrative_hint =
        truncate_narrative_hint(&effective_complex_emotion.narrative_hint);
    let parsed_adult_beat = matches!(mode, TurnMode::CoPresent)
        .then(|| {
            crate::domain::adult_interaction::parse_reply(
                &clean_reply,
                role,
                ctx.req.adult.as_ref(),
            )
        })
        .flatten();
    let semantic_reply = parsed_adult_beat
        .as_ref()
        .map(crate::domain::adult_interaction::transcript_reply)
        .unwrap_or_else(|| clean_reply.clone());
    // `reply_mode` is a presentation protocol for ordinary co-present turns.
    // Resolve it before any policy/profile/memory consumer so protocol markers
    // never become durable semantic state. Adult envelopes, staged beats, and
    // RemoteLife keep their own single-message contracts.
    let reply_mode_config =
        if matches!(mode, TurnMode::CoPresent) && parsed_adult_beat.is_none() && !ctx.is_staged() {
            effective_reply_mode(role)
        } else {
            None
        };
    let semantic_reply_for_state = reply_mode_config
        .as_ref()
        .map(|cfg| present_reply(cfg, &semantic_reply).joined)
        .unwrap_or_else(|| semantic_reply.clone());
    let synthetic_adult_action = ctx.req.adult.as_ref().is_some_and(|adult| {
        adult.gates_open()
            && !matches!(
                adult.action,
                crate::models::dto::AdultInteractionAction::Message
            )
    });

    let mut policy = analyze_bot_emotion_and_policy(
        state,
        scene_id,
        srid,
        user_message,
        &semantic_reply_for_state,
        pre,
        middle,
        ctx.runtime_snapshot.emotion.clone(),
        dominant_emotion_from_labels(&effective_complex_emotion.labels),
        effective_complex_emotion.source.as_str(),
        llm.main_llm_fallback,
    )
    .await?;

    // This display hint never changes the persisted emotion/relationship policy.
    // Invalid analysis labels cannot invalidate an independently valid display
    // hint. Missing hints and failed main-model calls keep the old fallback.
    if matches!(mode, TurnMode::CoPresent) && !llm.main_llm_fallback {
        if let Some(hint) = parsed_reply.portrait_hint {
            policy.portrait_emotion_str = hint.emotion.to_string();
            policy.portrait_intensity = hint.intensity;
        }
    }

    if !ctx.persists_user_state() {
        let (display_reply, raw_reply, adult_beat) =
            if let Some(mut beat) = parsed_adult_beat.clone() {
                let (dialogue, processed_raw) = apply_reply_post_processor(
                    state,
                    role,
                    mrid,
                    scene_id,
                    srid,
                    user_message,
                    beat.dialogue.as_str(),
                    ctx.req.include_raw_reply == Some(true),
                );
                beat.dialogue = dialogue.clone();
                let raw = if ctx.req.include_raw_reply == Some(true) {
                    Some(clean_reply.clone())
                } else {
                    processed_raw
                };
                (dialogue, raw, Some(beat))
            } else {
                let (display, raw) = apply_reply_post_processor(
                    state,
                    role,
                    mrid,
                    scene_id,
                    srid,
                    user_message,
                    &clean_reply,
                    ctx.req.include_raw_reply == Some(true),
                );
                (display, raw, None)
            };
        let persist = PostPersistOutcome {
            favor_current: pre.relation.favorability_before,
            movement: false,
            portrait_emotion_str: policy.portrait_emotion_str.clone(),
            visual_state_id: resolve_visual_state_for_role(
                role,
                policy.portrait_emotion_str.as_str(),
                policy
                    .portrait_intensity
                    .or(Some(effective_complex_emotion.intensity)),
                state.host_profile.visual_presentation_mode.as_deref(),
            ),
        };
        let chat_ids = ChatAppendIds::default();
        return Ok(assemble_send_message_response(&PostLlmCtx {
            mode,
            immersive,
            scene_id,
            role,
            user_message,
            display_reply,
            adult_beat,
            raw_reply,
            reply_presentation: None,
            dual_core_degraded: ctx.dual_core_degraded,
            distro_visual_mode: ctx.state.host_profile.visual_presentation_mode.as_deref(),
            movement: false,
            effects_persisted: false,
            artifacts: TurnArtifacts {
                middle,
                pre,
                llm,
                policy: &policy,
                persist: &persist,
                chat_ids: &chat_ids,
            },
        }));
    }

    if !synthetic_adult_action {
        spawn_profile_evolution_after_llm(
            state,
            Arc::clone(&primary_llm),
            Arc::clone(&ctx.role_arc),
            srid,
            path_label,
            pre,
            middle,
            user_message,
            &semantic_reply_for_state,
        );
    }

    let persist_out = persist_atomic_movement_portrait(
        state,
        mode,
        primary_llm,
        role,
        ctx.ids(),
        scenes,
        if synthetic_adult_action {
            ""
        } else {
            user_message
        },
        pre,
        middle,
        &effective_complex_emotion,
        &policy,
        &semantic_reply_for_state,
        if ctx
            .req
            .adult
            .as_ref()
            .is_some_and(crate::models::dto::AdultInteractionRequest::gates_open)
        {
            "adult"
        } else {
            "ordinary"
        },
    )
    .await?;

    if matches!(mode, TurnMode::CoPresent)
        && !effective_complex_emotion.source.eq(FAST_INTENSITY_SOURCE)
        && role_complex_emotion_backend(ctx.session_config.slot_registry.as_ref()).persists_hint()
    {
        let hint = effective_complex_emotion.narrative_hint.clone();
        if !hint.trim().is_empty() {
            crate::domain::complex_emotion_store::persist_stored_narrative_hint(state, srid, hint)
                .await;
        } else if emo_marker.is_some() {
            // v1.8 补充①（分支 2）：有 [EMO] 但 narrative_hint 缺失/空 → 清空 store
            crate::domain::complex_emotion_store::persist_stored_narrative_hint(
                state,
                srid,
                String::new(),
            )
            .await;
        }
    }

    let (display_reply, raw_reply, adult_beat, transcript_reply, reply_presentation) =
        if let Some(mut beat) = parsed_adult_beat {
            let (dialogue, processed_raw) = apply_reply_post_processor(
                state,
                role,
                mrid,
                scene_id,
                srid,
                user_message,
                beat.dialogue.as_str(),
                ctx.req.include_raw_reply == Some(true),
            );
            beat.dialogue = dialogue.clone();
            let transcript = crate::domain::adult_interaction::transcript_reply(&beat);
            let raw = if ctx.req.include_raw_reply == Some(true) {
                Some(clean_reply.clone())
            } else {
                processed_raw
            };
            (dialogue, raw, Some(beat), transcript, None)
        } else {
            let (display, raw) = apply_reply_post_processor(
                state,
                role,
                mrid,
                scene_id,
                srid,
                user_message,
                &clean_reply,
                ctx.req.include_raw_reply == Some(true),
            );
            let presentation = reply_mode_config
                .as_ref()
                .map(|cfg| present_reply(cfg, &display));
            let joined = presentation
                .as_ref()
                .map(|p| p.joined.clone())
                .unwrap_or_else(|| display.clone());
            let dto = presentation
                .filter(|p| p.segments.len() > 1)
                .map(|p| ReplyPresentationDto {
                    segments: p.segments,
                    delays_ms: p.delays_ms,
                });
            (joined.clone(), raw, None, joined, dto)
        };

    let chat_ids = append_turn_to_chat_storage(
        state,
        mode,
        ctx.ids(),
        role,
        pre,
        llm,
        &policy,
        user_message,
        &transcript_reply,
        synthetic_adult_action,
        Some(&effective_complex_emotion),
        reply_presentation.as_ref().map(|p| p.segments.as_slice()),
        reply_presentation.as_ref().map(|p| p.delays_ms.as_slice()),
        ctx.req.chat_thread_id.as_deref(),
    )
    .await;

    if matches!(mode, TurnMode::CoPresent) {
        if let Err(error) = crate::domain::narrative_continuity::update_after_reply(
            state,
            role,
            srid,
            scene_id,
            &transcript_reply,
        )
        .await
        {
            tracing::warn!(
                target: "oclive_continuity",
                role_id = %srid,
                scene_id,
                error = %error,
                "narrative continuity transition failed; preserving previous state"
            );
        }
    }

    persist_non_profile_personality_delta(state, role, srid, middle).await;

    if matches!(mode, TurnMode::CoPresent) {
        let policy = effective_turn_thinking_policy(&state.host_profile, role);
        if let Err(e) = update_turn_thinking_runtime_state(
            &state.turn_thinking_state(),
            srid,
            &policy,
            middle.ai_event_type,
            user_message,
        )
        .await
        {
            tracing::warn!(
                target: "oclive_turn",
                role_id = %srid,
                error = %e,
                "turn_thinking runtime state update failed"
            );
        }
    }

    let response = assemble_send_message_response(&PostLlmCtx {
        mode,
        immersive,
        scene_id,
        role,
        user_message,
        display_reply,
        adult_beat,
        raw_reply,
        reply_presentation,
        dual_core_degraded: ctx.dual_core_degraded,
        distro_visual_mode: ctx.state.host_profile.visual_presentation_mode.as_deref(),
        movement: persist_out.movement,
        effects_persisted: true,
        artifacts: TurnArtifacts {
            middle,
            pre,
            llm,
            policy: &policy,
            persist: &persist_out,
            chat_ids: &chat_ids,
        },
    });

    let post_llm_ms = t_post_llm.elapsed().as_millis() as u64;
    let duration_ms = t0.elapsed().as_millis() as u64;
    tracing::info!(
        target: "oclive_chat",
        path_label = path_label,
        role_id = %mrid,
        scene_id = %scene_id,
        duration_ms = duration_ms,
        main_llm_fallback = llm.main_llm_fallback,
        offer_destination_picker = response.offer_destination_picker,
        offer_together_travel = response.offer_together_travel,
        "send_message end",
    );
    tracing::debug!(
        target: "oclive_chat",
        path_label = path_label,
        preflight_ms = preflight_ms,
        pre_main_llm_ms = pre_main_llm_ms,
        main_llm_ms = llm.main_llm_ms,
        post_llm_ms = post_llm_ms,
        duration_ms = duration_ms,
        "send_message stage timing",
    );

    Ok(response)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fast_turn_without_marker_does_not_latch_previous_emotion() {
        assert_eq!(
            resolve_bot_emotion(None, Some("happy"), FAST_INTENSITY_SOURCE, false),
            Emotion::Neutral,
        );
    }

    #[test]
    fn declared_emotion_remains_authoritative_on_fast_turn() {
        assert_eq!(
            resolve_bot_emotion(
                Some(Emotion::Angry),
                Some("happy"),
                FAST_INTENSITY_SOURCE,
                false,
            ),
            Emotion::Angry,
        );
    }

    #[test]
    fn degraded_deep_turn_preserves_previous_emotion() {
        assert_eq!(
            resolve_bot_emotion(None, Some("sad"), "deep_builtin_degraded", false),
            Emotion::Sad,
        );
    }

    #[test]
    fn generated_fallback_preserves_previous_emotion_on_fast_turn() {
        assert_eq!(
            resolve_bot_emotion(None, Some("sad"), FAST_INTENSITY_SOURCE, true),
            Emotion::Sad,
        );
    }
}
