# Project current status (fact snapshot)

**SSOT scope**: current versions and candidate delivery status. [RELEASE_VERSIONING](../development/RELEASE_VERSIONING.md) owns versioning rules; MODULE_MAP owns runtime responsibilities. Other entry pages link here rather than duplicating the current-version table.

[中文](../../creator-docs/getting-started/PROJECT_CURRENT_STATUS.md)

**Snapshot date**: 2026-12-30. Update when versions or delivery status change; editing this page does not create new runtime verification.

---

## App and repo version

| Item | Value |
|------|--------|
| Desktop app semver | **0.6.0** ([package.json](../../package.json), [Tauri config](../../distros/desktop-tauri/tauri.conf.json), [desktop manifest](../../distros/desktop-tauri/Cargo.toml) agree) |
| Windows MSI numeric version | **0.6.0.20**, mapped to the desktop app independently of CLI/kernel versions |
| CLI / runtime / validation | **0.1.0 / 0.2.0 / 0.1.0**; [CLI](../../kernel/crates/oclive-cli/Cargo.toml), [runtime](../../kernel/crates/oclive_kernel_runtime/Cargo.toml), [validation](../../kernel/crates/oclive_validation/Cargo.toml) manifests |
| Default HTTP API (`--api`) | `http://127.0.0.1:8420` (`GET /health` is public for readiness; all other routes require `OCLIVE_API_TOKEN` by default) |
| User-visible change log | **[CHANGELOG.en.md](../../CHANGELOG.en.md)** (English) · **[CHANGELOG.md](../../CHANGELOG.md)** (Chinese; keep both in sync for each entry) |

---

## What this repo (`oclivenewnew`) delivers

- **2026-12-30 Chat Pro 0.6.0 release preparation.** The standard account checks on rc.19 prompted a fix for restoring automatic Ollama addresses. The Windows build is unsigned and includes neither Ollama nor model weights. Public release is pending.
- **2026-12-26 Chat Pro rc.19 internal candidate.** On rc.18 the standard account retained its automatic model address across restart. On rc.19 verify restoring a question before sending, inspecting errors in a small window and distinguishing address previews from saved settings. Natural installer contention remains unobserved on the test machine.

- **2026-12-18 Chat Pro rc.18 internal candidate.** The rc.17 standard-user run verified the upgrade, history and both WebView cleanup choices. Retest endpoint selection, diagnostics, recovery and narrow windows on rc.18. Retry in the same installer passed with a controlled file lock on the development machine. Natural contention remains unobserved on the test machine.

- **2026-12-17 Chat Pro rc.17 internal candidate.** The rc.16 standard-user test covered all 13 steps. Six of seven in-scope checks passed. The target files were not naturally locked, so retry under contention remains unverified on that machine. Retest the EXE upgrade, WebView-only cleanup, Ollama endpoint selection and responsive workspace on the installed rc.17 build.

- **2026-11-20 rc.15 standard-user report and rc.16 source.** The rc.14 kernel was still running in the target directory. The rc.15 installer stopped after writing some files. The rc.16 changes address the EXE upgrade preflight, where the previous uninstaller runs, and cleanup of the recorded install path. Same-path upgrades, uninstall, and history retention under a standard account require results from the new installed candidate.

- **2026-11-14 rc.15 internal candidate.** Includes fixes from `47b9a699` for startup connection status, model-timeout diagnostics and chat retry. On the development PC, an isolated run with a real 7B model covered continued chat after database restoration, retry after a timeout, first chat in the default scene and memory across conversations. The internal candidate is unsigned. Independent acceptance follows the actual installed artifacts and the test machine's report.

- **2026-11-13 rc.14 independent-machine report.** The installed EXE from freeze `f8df1533` recorded one pass, three failures and eight untested cases. Explicit reads showed error details when the database was missing. Windows Application Control blocked a standalone desktop launch, the kernel on reconnect after restoring the database, and uninstall from the original path. Why a later uninstaller process could not read its registration remains unreproduced. MSI identity was verified. MSI installation, continuation with a real 7B model and independent-account uninstall remain untested.

- **2026-11-09 rc.14 internal candidate.** Includes repair commit `97f08db0` for manual reconnect in the installed desktop app. The candidate manifest identifies the installers, frozen commit and bundled kernel. The first reconnect after restoring the original database is the priority retest. Sidebar entry before preload and full uninstall coverage are pending.

- **2026-11-09 rc.13 independent-machine report.** The installed EXE from freeze `83cc1b12` recorded eight passes, one failure and three untested cases. Restored-history continuation with a real 7B model and a normal restart passed. The 40 historical migration files match the bytes shipped with rc.12. The first manual reconnect after database restoration failed. Sidebar entry before preloading finishes, full U1 wizard coverage and independent-account uninstall U2 still have pending steps. MSI `0.6.0.13` identity was verified and installation remains pending.

- **2026-11-07 rc.12 report and source follow-up.** The report records 8 passes, 1 failure and 1 untested case. Ordinary double-click uninstall from the original path, explicit-memory first replies and missing-database protection passed; resuming a recent conversation after restoring history failed. Independent-account uninstall U2 remains untested. Follow-up frontend fixes address history scene selection and role-library startup reads; see [CHANGELOG](../../CHANGELOG.en.md). The next candidate must retest restored-history continuation, with original-package results and new-source evidence recorded separately.

- **2026-11-07 rc.12 internal candidate.** Includes the rc.11 follow-up fixes for uninstall registration verification, confirmed long-term memory writes, and the startup probe. The frozen manifest identifies the installers, bundled kernel, and independent-machine retest scope.

- **2026-11-06 rc.11 internal candidate.** Follows the rc.10 Windows acceptance report with verified EXE uninstall ordering and persistent diagnostics. The new candidate manifest identifies the installers and the U1 and U2 retest scope.

- **2026-11-06 rc.10 internal candidate.** Includes the fixes for retryable uninstall registration, verified explicit recall, and reconnect when local history blocks startup. The new candidate manifest identifies the installers, bundled kernel, and independent-machine checks.

- **2026-11-05 rc.9 internal candidate.** Includes fixes for explicit memory routing, history database startup protection, desktop startup diagnostics and EXE uninstall registration. The frozen manifest identifies the installers, development-machine evidence and independent-machine checks still due. Public release follows its own formal gates.

- **2026-11-05 rc.8 follow-up and source repair.** Independent-machine testing found failures in history retrieval and cross-conversation recall of user facts. The desktop routing fix for explicit memory requests passed targeted local regression testing. The read-only archive confirmed that SQLite lacked the target conversation while its mirror survived. An isolated local test reproduced silent empty database creation and verified the startup guard. The original runtime path and the cause of the database change remain unconfirmed. Archive recovery and acceptance of a new installed candidate are pending. The next candidate needs verification against its own frozen revision.

- **2026-11-03 rc.8 acceptance-candidate preparation**: promote these fixes to a distinct desktop candidate; version manifests and the corresponding MSI mapping change while CLI / runtime / validation versions remain independent. Build, formal CI, installed-image checks and independent-machine retests are identified by the new package manifest. This page does not predeclare delivery or acceptance complete.

- **2026-11-03 rc.7 independent-machine feedback**: installation, real local 7B chat and restart continuation ran on a separate Windows machine with existing VC++ / WebView2. The 16-item record has 9 passes, 5 failures and 2 untested items; overall acceptance has not passed. Source follow-ups for portraits, internal markers, identity display, Help Escape and log reading are in the [CHANGELOG](../../CHANGELOG.en.md) and require a new installed candidate to be retested; delivered rc.7 artifacts remain unchanged. This is not clean-Windows proof. Missing-dependency environments, old-data upgrades and database recovery do not inherit a pass.

- **Product rules confirmed in this follow-up**: Chat Pro keeps one window and raises it on a second launch. Explicit ordinary-chat stop cancels upstream generation, preserves generated text and marks it stopped. Source implementation and local checks do not replace the next installed candidate's independent-machine acceptance.

- **2026-10-30 rc.3 internal candidate**: this candidate consolidates the role workspace and later reliability fixes; execution and packaging boundaries are owned by the [rc.3 wave](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/debt-marathon/waves/WAVE-20261030-CHATPRO-RC3.md). The old desktop rc.2 directory and ZIP were verified and archived. Installer, bundled kernel and guides must bind the same frozen commit, identified by `PACKAGE-MANIFEST.txt` and `SHA256SUMS.txt`. No public release.

- **Chat Pro internal candidate**: role library → character workspace, separate recent conversations per character, identity/relationship, records, model connection, categorized settings and Help & recovery. See [USER_MANUAL](USER_MANUAL.md) and the [legacy/deferred surface map](../../handoff/MODULE_MAP_AND_HANDOFF.md#chatpro-deferred-surfaces). Installers bundle neither model runners nor weights.
- **Candidate acceptance boundary.** Each new candidate requires its own applicable source gates, formal remote CI, isolated installation and native-path checks, identified by that candidate SHA and package manifest. The delivered rc.14 has no Authenticode signature. Retesting under the same Windows Application Control policy requires a signed candidate trusted by the target machine and verification of its installed artifacts.
- **Runtime**: Tauri desktop, role-pack import, `process_message`, six slots, directory / Remote plugins, local HTTP `--api`, and the stable Rust in-process facade **`oclive_kernel_host::OcliveKernel`** that starts neither Tauri nor HTTP; see [architecture overview](OCLIVE_ARCHITECTURE_OVERVIEW.md).
- **Included source scope**: workspace resolution, diagnostic authentication redaction and cloud-probe save/lifecycle handling are in the [first follow-up](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/debt-marathon/waves/WAVE-20261027-CHATPRO-ROUND-REVIEW.md#review-fixes); role/grant/plugin/snapshot recovery is in the [batched fixes](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/debt-marathon/waves/WAVE-20261028-REVIEW-FIXES.md), and RPC/migration/mirror ordering is in the [Host follow-up](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/debt-marathon/waves/WAVE-20261029-HOST-RELIABILITY.md). Each wave retains its original SHA-bound evidence; the old rc.2 package does not automatically contain these changes.
- **Kernel programme**: the **K0–K5** code paths are closed and complete in-process turns are verified. **P2 (OTA / remote logs, etc.)** and **V-EMBED-01 Linux/ARM/hardware, resource-budget, and long-soak proof** remain open; evidence: [KERNEL_IMPLEMENTATION_PLAN.md](KERNEL_IMPLEMENTATION_PLAN.md) and root [AGENTS.md](../../AGENTS.md).
- **Release gates**: [CONTRIBUTING](../../CONTRIBUTING.en.md), CI, and the active [TECHNICAL_DEBT_INVENTORY](../../handoff/TECHNICAL_DEBT_INVENTORY.md).

---

## Sister repos and i18n

- **oclive-pack-editor**, **oclive-vscode**, and **oclive-plugin-market** integrate through role packs, plugin contracts, and distro profiles; the launcher is archived.
- **Four-repo UI bilingual baseline**: historical [I18N_FOUR_REPO_BASELINE.md](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/archive/I18N_FOUR_REPO_BASELINE.md).
- **Creator English docs (`creator-docs-en/`)**: closure scope and update rules: [Documentation bilingual closure baseline](../README.md#documentation-bilingual-closure-baseline) in `creator-docs-en/README.md` (Chinese `creator-docs/` remains authoritative; roadmap long reads may stay Chinese-only).

---

## Roadmap and alignment habits

| Need | Doc |
|------|-----|
| Monthly vision | [../../creator-docs/roadmap/VISION_ROADMAP_MONTHLY.md](../../creator-docs/roadmap/VISION_ROADMAP_MONTHLY.md) |
| Experience backlog | [../../creator-docs/roadmap/BACKLOG_EXPERIENCE_AND_ECOSYSTEM.md](../../creator-docs/roadmap/BACKLOG_EXPERIENCE_AND_ECOSYSTEM.md) |
| Active engineering debt and freezes | [TECHNICAL_DEBT_INVENTORY](../../handoff/TECHNICAL_DEBT_INVENTORY.md) |

Before release or contract changes: root [README.md](../../README.md) `npm run check` / `check:release`, and update **both** CHANGELOG files for user-visible changes.
