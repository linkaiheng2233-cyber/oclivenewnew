//! Atomic SQLite transaction for one chat turn's **memory / runtime / events** tables.
//!
//! **Intentionally separate from chat transcript storage** (`chat_sessions` / `chat_messages` via
//! [`HybridConversationStore`](crate::infrastructure::chat_storage::HybridConversationStore)):
//! memory commit succeeds even when JSON mirror append fails (`chat_persist_failed` on the response).
//! Cross-store single-commit would require outbox/compensation (see handoff `CHAT_STORAGE_ARCHITECTURE.md`).

#![allow(clippy::too_many_arguments)]

use super::memory_merge::{merge_in_tx_with_match, MergeOutcome};
use super::{log_txn_finish, ChatTurnTxInput, DbManager};
use crate::error::{AppError, Result};
use crate::models::PersonalityVector;
use chrono::Utc;
use sqlx::{Sqlite, Transaction};
use std::sync::atomic::Ordering;
use std::time::Instant;

async fn persist_personality(
    tx: &mut Transaction<'_, Sqlite>,
    role_id: &str,
    personality: &PersonalityVector,
    user_relation_key: &str,
    now: &str,
    started: &Instant,
) -> Result<()> {
    crate::txn_step!(
        role_id,
        started,
        "TXN_PERSONALITY_INSERT_FAILED",
        "insert_personality_vector",
        sqlx::query(
            "INSERT INTO personality_vector
             (role_id, effective_personality, reason, created_at)
             VALUES (?, ?, ?, ?)",
        )
        .bind(role_id)
        .bind(personality.to_json_vec())
        .bind("chat_turn")
        .bind(now)
        .execute(tx.as_mut())
    );

    crate::txn_step!(
        role_id,
        started,
        "TXN_IDENTITY_ENSURE_FAILED",
        "ensure_identity_stats_row_tx",
        sqlx::query(
            "INSERT OR IGNORE INTO role_identity_stats (role_id, user_relation_key, favorability, relation_state, updated_at)
             VALUES (?, ?,
                COALESCE((SELECT current_favorability FROM role_runtime WHERE role_id = ?), 0),
                COALESCE((SELECT relation_state FROM role_runtime WHERE role_id = ?), 'Stranger'),
                ?)",
        )
        .bind(role_id)
        .bind(user_relation_key)
        .bind(role_id)
        .bind(role_id)
        .bind(now)
        .execute(tx.as_mut())
    );

    Ok(())
}

async fn upsert_relation_favor(
    tx: &mut Transaction<'_, Sqlite>,
    role_id: &str,
    user_relation_key: &str,
    relation_state: &str,
    favor_delta: f64,
    current_emotion: &str,
    now: &str,
    started: &Instant,
) -> Result<f64> {
    let (favor_after, relation_after): (f64, String) = match sqlx::query_as(
        "UPDATE role_identity_stats
         SET favorability = favorability + ?,
             relation_state = ?,
             updated_at = ?
         WHERE role_id = ? AND user_relation_key = ?
         RETURNING favorability, relation_state",
    )
    .bind(favor_delta)
    .bind(relation_state)
    .bind(now)
    .bind(role_id)
    .bind(user_relation_key)
    .fetch_one(tx.as_mut())
    .await
    {
        Ok(row) => row,
        Err(e) => {
            let msg = e.to_string();
            tracing::error!(
                "tx step failed code=TXN_IDENTITY_FAVOR_UPDATE_FAILED role_id={} err={} elapsed_ms={}",
                role_id,
                msg,
                started.elapsed().as_millis()
            );
            return Err(AppError::TransactionError {
                code: "TXN_IDENTITY_FAVOR_UPDATE_FAILED",
                message: msg,
            });
        }
    };

    let favor_current: f64 = match sqlx::query_scalar(
        "INSERT INTO role_runtime (role_id, current_favorability, current_emotion, relation_state, emotion_updated_at, relation_updated_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(role_id) DO UPDATE SET
             current_favorability = excluded.current_favorability,
             relation_state = excluded.relation_state,
             current_emotion = excluded.current_emotion,
             emotion_updated_at = excluded.emotion_updated_at,
             relation_updated_at = excluded.relation_updated_at,
             updated_at = excluded.updated_at
         RETURNING current_favorability",
    )
    .bind(role_id)
    .bind(favor_after)
    .bind(current_emotion)
    .bind(relation_after.as_str())
    .bind(now)
    .bind(now)
    .bind(now)
    .fetch_one(tx.as_mut())
    .await
    {
        Ok(v) => v,
        Err(e) => {
            let msg = e.to_string();
            tracing::error!(
                "tx step failed code=TXN_RUNTIME_UPSERT_FAILED role_id={} err={} elapsed_ms={}",
                role_id,
                msg,
                started.elapsed().as_millis()
            );
            return Err(AppError::TransactionError {
                code: "TXN_RUNTIME_UPSERT_FAILED",
                message: msg,
            });
        }
    };

    crate::txn_step!(
        role_id,
        started,
        "TXN_FAVORABILITY_HISTORY_INSERT_FAILED",
        "insert_favorability_history",
        sqlx::query(
            "INSERT INTO favorability_history (role_id, delta, reason, created_at) VALUES (?, ?, ?, ?)",
        )
        .bind(role_id)
        .bind(favor_delta)
        .bind("chat")
        .bind(now)
        .execute(tx.as_mut())
    );

    Ok(favor_current)
}

async fn record_memory_and_event(
    db: &DbManager,
    tx: &mut Transaction<'_, Sqlite>,
    role_id: &str,
    memory_content: &str,
    memory_scope: &str,
    memory_importance: f64,
    memory_fifo_limit: i32,
    memory_similarity_threshold: Option<f64>,
    event: &crate::models::Event,
    scene_id: &str,
    now: &str,
    started: &Instant,
) -> Result<i64> {
    // Low-value or empty memory must not pollute `long_term_memory`; skip the merge entirely
    // (mirrors the guard in `merge_long_term_memory_line`). Previously `merge_in_tx` ran
    // unconditionally, so the "skipped" log fired *after* the row was already inserted/updated.
    let inserted_new_memory = if memory_importance <= 0.0 || memory_content.trim().is_empty() {
        tracing::info!(role_id = role_id, reason = "low_value", "tx memory skipped");
        false
    } else {
        let merge_outcome = merge_in_tx_with_match(
            tx,
            role_id,
            scene_id,
            memory_content,
            memory_importance,
            memory_similarity_threshold,
            memory_scope,
        )
        .await
        .map_err(|e| AppError::TransactionError {
            code: "TXN_MEMORY_MERGE_FAILED",
            message: e.to_string(),
        })?;
        merge_outcome == MergeOutcome::New
    };

    let bridge_inserted = if memory_scope == "adult" {
        let bridge = "与用户曾有过双方同意的亲密互动，关系仍然延续；普通聊天只保留这一概括。";
        let result = sqlx::query(
            "INSERT INTO long_term_memory
             (role_id, content, importance, weight, created_at, scene_id, mention_count, content_scope)
             SELECT ?, ?, 0.35, 1.0, ?, ?, 1, 'ordinary'
             WHERE NOT EXISTS (
               SELECT 1 FROM long_term_memory
               WHERE role_id = ? AND content_scope = 'ordinary' AND content = ?
             )",
        )
        .bind(role_id)
        .bind(bridge)
        .bind(now)
        .bind(scene_id)
        .bind(role_id)
        .bind(bridge)
        .execute(tx.as_mut())
        .await
        .map_err(|e| AppError::TransactionError {
            code: "TXN_MEMORY_BRIDGE_FAILED",
            message: e.to_string(),
        })?;
        result.rows_affected() > 0
    } else {
        false
    };

    let mut memory_count = db
        .long_term_row_counts
        .get(role_id)
        .map(|n| n.load(Ordering::Relaxed))
        .unwrap_or(-1);
    if memory_count < 0 {
        memory_count =
            sqlx::query_scalar("SELECT COUNT(*) FROM long_term_memory WHERE role_id = ?")
                .bind(role_id)
                .fetch_one(tx.as_mut())
                .await
                .map_err(|e| AppError::TransactionError {
                    code: "TXN_MEMORY_COUNT_FAILED",
                    message: e.to_string(),
                })?;
    }
    if inserted_new_memory {
        memory_count += 1;
    }
    if bridge_inserted {
        memory_count += 1;
    }
    // Compute the final count but defer the in-memory cache write until after the
    // transaction commits, so a rollback cannot leave the cached counter drifted.
    let mut final_memory_count = memory_count;
    if memory_count > i64::from(memory_fifo_limit) {
        crate::txn_step!(
            role_id,
            started,
            "TXN_MEMORY_FIFO_TRIM_FAILED",
            "trim_memory_fifo",
            sqlx::query(
                "DELETE FROM long_term_memory
                 WHERE id IN (
                    SELECT id FROM long_term_memory
                    WHERE role_id = ?
                    ORDER BY id DESC
                    LIMIT -1 OFFSET ?
                 )",
            )
            .bind(role_id)
            .bind(memory_fifo_limit)
            .execute(tx.as_mut())
        );
        final_memory_count = i64::from(memory_fifo_limit);
    }

    crate::txn_step!(
        role_id,
        started,
        "TXN_EVENT_INSERT_FAILED",
        "insert_event",
        sqlx::query(
            "INSERT INTO events (role_id, event_type, user_emotion, bot_emotion, created_at)
             VALUES (?, ?, ?, ?, ?)",
        )
        .bind(role_id)
        .bind(event.event_type.as_ref())
        .bind(&event.user_emotion)
        .bind(&event.bot_emotion)
        .bind(now)
        .execute(tx.as_mut())
    );

    Ok(final_memory_count)
}

async fn record_short_term(
    db: &DbManager,
    tx: &mut Transaction<'_, Sqlite>,
    role_id: &str,
    user_message: &str,
    bot_reply: &str,
    memory_scope: &str,
    current_emotion: &str,
    scene_id: &str,
    memory_fifo_limit: i32,
    now: &str,
    started: &Instant,
) -> Result<i64> {
    crate::txn_step!(
        role_id,
        started,
        "TXN_SHORT_TERM_INSERT_FAILED",
        "insert_short_term_memory",
        sqlx::query(
            "INSERT INTO short_term_memory
             (role_id, user_input, bot_reply, emotion, scene, created_at, content_scope)
             VALUES (?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(role_id)
        .bind(user_message)
        .bind(bot_reply)
        .bind(current_emotion)
        .bind(scene_id)
        .bind(now)
        .bind(memory_scope)
        .execute(tx.as_mut())
    );

    let mut short_term_count = db
        .short_term_row_counts
        .get(role_id)
        .map(|n| n.load(Ordering::Relaxed))
        .unwrap_or(-1);
    if short_term_count < 0 {
        short_term_count =
            sqlx::query_scalar("SELECT COUNT(*) FROM short_term_memory WHERE role_id = ?")
                .bind(role_id)
                .fetch_one(tx.as_mut())
                .await
                .map_err(|e| AppError::TransactionError {
                    code: "TXN_SHORT_TERM_COUNT_FAILED",
                    message: e.to_string(),
                })?;
    }
    short_term_count += 1;
    // Defer the in-memory cache write until after commit to avoid drift on rollback.
    let short_term_limit = i64::from(memory_fifo_limit);
    let mut final_short_term_count = short_term_count;
    if short_term_count > short_term_limit {
        crate::txn_step!(
            role_id,
            started,
            "TXN_SHORT_TERM_TRIM_FAILED",
            "trim_short_term_fifo",
            sqlx::query(
                "DELETE FROM short_term_memory
                 WHERE role_id = ? AND id NOT IN (
                    SELECT id FROM short_term_memory
                    WHERE role_id = ?
                    ORDER BY id DESC
                    LIMIT ?
                 )",
            )
            .bind(role_id)
            .bind(role_id)
            .bind(short_term_limit)
            .execute(tx.as_mut())
        );
        final_short_term_count = short_term_limit;
    }

    Ok(final_short_term_count)
}

async fn commit_chat_turn(
    tx: Transaction<'_, Sqlite>,
    role_id: &str,
    favor_current: f64,
    started: Instant,
) -> Result<f64> {
    tx.commit().await.map_err(|e| {
        tracing::error!(
            "tx commit failed code=TXN_COMMIT_FAILED role_id={} err={} elapsed_ms={}",
            role_id,
            e,
            started.elapsed().as_millis()
        );
        AppError::TransactionError {
            code: "TXN_COMMIT_FAILED",
            message: e.to_string(),
        }
    })?;
    log_txn_finish(
        "apply_chat_turn_atomic",
        role_id,
        started.elapsed().as_millis(),
    );
    Ok(favor_current)
}

pub(super) async fn apply_chat_turn_atomic(
    db: &DbManager,
    input: ChatTurnTxInput<'_>,
    confirm_memory: bool,
) -> Result<f64> {
    if confirm_memory && (input.memory_importance <= 0.0 || input.memory_content.trim().is_empty())
    {
        return Err(AppError::TransactionError {
            code: "TXN_MEMORY_MERGE_FAILED",
            message: "The memory policy did not allow the requested write".into(),
        });
    }
    let role_id = input.role_id;
    let started = Instant::now();
    let mut tx = db
        .pool
        .begin()
        .await
        .map_err(|e| AppError::TransactionError {
            code: "TXN_BEGIN_FAILED",
            message: e.to_string(),
        })?;
    let now = Utc::now().to_rfc3339();

    persist_personality(
        &mut tx,
        role_id,
        input.personality,
        input.user_relation_key,
        &now,
        &started,
    )
    .await?;
    let favor_current = upsert_relation_favor(
        &mut tx,
        role_id,
        input.user_relation_key,
        input.relation_state,
        input.favor_delta,
        input.current_emotion,
        &now,
        &started,
    )
    .await?;
    let final_long_term_count = record_memory_and_event(
        db,
        &mut tx,
        role_id,
        input.memory_content,
        input.memory_scope,
        input.memory_importance,
        input.memory_fifo_limit,
        (!confirm_memory).then_some(input.memory_similarity_threshold),
        input.event,
        input.scene_id,
        &now,
        &started,
    )
    .await?;
    if confirm_memory {
        let retained: bool = sqlx::query_scalar(
            "SELECT EXISTS (
                SELECT 1 FROM long_term_memory
                WHERE role_id = ? AND content_scope = ? AND content = ?
            )",
        )
        .bind(role_id)
        .bind(input.memory_scope)
        .bind(input.memory_content)
        .fetch_one(tx.as_mut())
        .await
        .map_err(|e| AppError::TransactionError {
            code: "TXN_MEMORY_MERGE_FAILED",
            message: e.to_string(),
        })?;
        if !retained {
            return Err(AppError::TransactionError {
                code: "TXN_MEMORY_MERGE_FAILED",
                message: "The requested memory was not retained by the transaction".into(),
            });
        }
    }
    let final_short_term_count = record_short_term(
        db,
        &mut tx,
        role_id,
        input.user_message,
        input.bot_reply,
        input.memory_scope,
        input.current_emotion,
        input.scene_id,
        input.memory_fifo_limit,
        &now,
        &started,
    )
    .await?;

    let favor = commit_chat_turn(tx, role_id, favor_current, started).await?;
    // Only mutate the in-memory row-count caches once the transaction has
    // committed, so a failed commit/rollback cannot drift the cached counters.
    db.set_long_term_count(role_id, final_long_term_count);
    db.set_short_term_count(role_id, final_short_term_count);
    Ok(favor)
}
