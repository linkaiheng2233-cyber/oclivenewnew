# Distro kernel lifecycle (SSOT)

**Scope clarification (2026-09-11):** this page governs the reference runtime's **process/deployment lifecycle**, not Kernel invocation semantics. Attach/spawn/replace, HTTP and SQLite are not minimal-Kernel prerequisites; logical Host responsibility is not identical to a client process. See [MODULE_MAP](../../handoff/MODULE_MAP_AND_HANDOFF.md#kernel-responsibilities).

[中文](../../creator-docs/kernel/DISTRO_KERNEL_LIFECYCLE.md)

Cross-host **single writer** model: one `oclive-kernel-server` on `127.0.0.1:8420` owns `%LOCALAPPDATA%/OCLive/data/app.db`. Desktop and VS Code use **HTTP clients** in this deployment model; other integrations are not universally required to use it.

## Architecture: decision up, execution down

The reference desktop renderer projects background role snapshots through the existing native `get_role_info` command and authenticated Rust transport. The API token stays outside the renderer; it no longer fetches `/role_snapshot` without authentication. Consumers reject responses after role, scene, chat-turn revision or poll-generation changes. External Hosts may still use the authenticated `/role_snapshot` endpoint; it has not been removed.

**Policy (Rust SSOT, no I/O)** lives in `oclive_kernel_runtime`. **Hosts** discover binaries, call policy, then **execute** attach / spawn / replace locally.

```text
GET /health (+ kernel_manifest, distro_id)
        │
        ▼
discover_spawn_kernel_candidates()   ← kernel_discovery.rs
        │
        ▼
resolve_kernel_action()              ← kernel_strategy.rs
        │
        ├── Attach
        ├── ReplaceAndAttach(candidate)
        ├── SpawnBest(candidate)
        └── FallbackBundled(candidate)
        │
        ▼
Host executes: kill :8420 · promote · spawn · status UI
```

| Layer | Module | Role |
|-------|--------|------|
| Discovery | `kernel_discovery.rs` | Tier scores, candidate list |
| Manifest | `kernel_manifest.rs` | `KernelBinaryManifest`, `cmp_for_capability` |
| Policy | `kernel_strategy.rs` | `resolve_kernel_action`, `KernelActionPlan` |
| Profile | `kernel_distro_profile.rs` | `DistroProfileRequirements`, `profile_satisfies_caller` |
| Policy input | `kernel_policy_input.rs` | `build_resolve_plan` (CLI + desktop SSOT) |
| Port ops | `kernel_port_ops.rs` | `terminate_listeners_on_port` |
| Health DTOs | `oclive_kernel_types::models::kernel` | `KernelHealthJson`, `ActiveProfileSummary` |
| CLI | `oclive kernel ensure` | Same policy + optional execution |
| VS Code | `oclive-vscode/src/kernelStrategy.ts` | `oclive-cli kernel ensure --plan-only` |
| Desktop | `distros/desktop-tauri/src/kernel_lifecycle/policy.rs` | Direct policy; attach-first fallback |

Hosts **no longer** each embed capability-compare logic.

## Discovery SSOT (Rust)

`kernel/crates/oclive_kernel_runtime/src/kernel_discovery.rs`

| Constant | Value | Tier |
|----------|-------|------|
| `PROMOTE_SCORE_THRESHOLD` | 88 | promote dev → shared |
| `SCORE_ENV` | 100 | `OCLIVE_KERNEL_BINARY` |
| `SCORE_DEV_FULL_RELEASE` | 94 | release |
| `SCORE_SHARED` | 88 | `%LOCALAPPDATA%/OCLive/runtime/` |
| `SCORE_BUNDLED` | 50 | extension / bundle `bin/` |

**Spawn ordering** is decided by `resolve_kernel_action`, not score alone.

## Startup order (profile-aware attach + bundled-first spawn)

| Phase | Question | SSOT |
|-------|----------|------|
| **A · Running** | Is `:8420` healthy and profile-compatible? | attach / replace |
| **B · Cold spawn** | Which binary when nothing listens? | **Caller bundled first** → shared → dev |

### A — When `/health` succeeds

1. `GET http://127.0.0.1:8420/health` → `kernel_manifest`, `active_profile_summary`
2. Parse caller **`DistroProfileRequirements`** from `distro.oclive.toml`
3. **Attach** when profile **satisfies** caller — even if a stronger local binary exists
4. **Replace** (`profile_mismatch`) when profiles conflict
5. **Pinned** `OCLIVE_KERNEL_BINARY` → always attach; warn on mismatch
6. **`binary_upgrade` replace** — **Frozen** for product; opt-in `OCLIVE_ALLOW_BINARY_UPGRADE=1`

### B — When offline (spawn)

1. **Caller bundled** `oclive-kernel-server`
2. **Shared fallback** — same `OCLIVE_APP_DATA` + profile + roles
3. **Dev builds** — monorepo / env pin

Bundled fail + shared OK → suspect **distro binary**; both fail → suspect **plugins / config**.

**Runtime truth**: Distro capabilities come from **`active_profile_summary`** (loaded `HostProfile`), **not** `kernel_manifest.feature_set`.

## Desktop / VS Code / CLI

- Desktop: `kernel_lifecycle/` — `policy.rs`, `ensure.rs`, `spawn.rs`, `watchdog.rs`
- VS Code: `kernelStrategy.ts` + `kernelClient.ts`; requires built `oclive-cli` in dev
- CLI: `cargo run -p oclive-cli -- kernel ensure --json --plan-only --distro vscode`; spawning a long-lived kernel requires `OCLIVE_API_TOKEN` (the CLI will not create an unrecoverable token). `GET /health` remains public for readiness; send `x-oclive-api-token` on all other routes.

## HTTP routes (kernel)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | Liveness + manifest + profile summary |
| POST | `/chat` | Turn |
| GET | `/role_info` | Full `RoleInfo` |
| POST | `/role/load` | Initialize role |
| GET | `/llm/ollama_endpoint` | Authenticated, role-independent JSON string used by diagnostics and repair. The saved address takes precedence over the startup environment, then localhost on port 11434. |
| GET/POST | `/llm/user_settings` | GET includes `ollamaBaseUrlSource` and `ollamaAutomaticBaseUrl`. Omit `ollamaBaseUrl` on save to preserve inheritance. Send an empty string to clear an override. |
| GET/POST | `/chat/*`, `/user_identity/*`, `/llm/*`, … | See ZH SSOT for full list |

When the desktop app starts or restarts a kernel, it passes only the `OLLAMA_BASE_URL` it received at launch. If unset, clearing and saving a manual override immediately selects `http://localhost:11434`. If the launch environment specifies the same address as the override, only the source changes. Refreshing the model list can preview the candidate before saving. Chat and diagnostics continue to use the active address.

## E2E

```bash
node scripts/e2e-distro-kernel.mjs --scenario spawn
node scripts/e2e-kernel-profile.mjs
node scripts/e2e-cross-host-memory.mjs
```

## Distro capability profile

Each distro ships `distro.oclive.toml`. Merge semantics: [DISTRO_CAPABILITY_PROFILE.md](DISTRO_CAPABILITY_PROFILE.md) §4.

## Bundled vs shared

| Term | Meaning |
|------|---------|
| **Distro bundled kernel** | Full server shipped with install — **default spawn** |
| **Shared fallback** | `%LOCALAPPDATA%/OCLive/runtime/` copy |
| **`promote_with_backup`** | Developer maintenance only |

## Related

- [DISTRO_CAPABILITY_PROFILE.md](DISTRO_CAPABILITY_PROFILE.md)
- [DISTRO_DEFAULT_PLUGINS.md](DISTRO_DEFAULT_PLUGINS.md)
- [KERNEL_SCHEDULER_RESCOPE.md](../../handoff/KERNEL_SCHEDULER_RESCOPE.md)
- [CROSS_HOST_MEMORY.md](../role-pack/CROSS_HOST_MEMORY.md)
