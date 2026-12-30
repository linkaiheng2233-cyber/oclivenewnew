# 项目现状（事实快照）

**SSOT 范围**：当前版本与候选发布状态的事实快照；版本规则由 [RELEASE_VERSIONING](../development/RELEASE_VERSIONING.md) 拥有，运行时职责由 MODULE_MAP 拥有。其他入口链接本页，不复制当前版本表。

[English](../../creator-docs-en/getting-started/PROJECT_CURRENT_STATUS.md)

**快照日期**：2026-12-30。随版本或交付状态变化更新；文档更新本身不产生新的运行验收。

---

## 应用与仓库版本

| 项 | 值 |
|----|-----|
| 桌面应用语义化版本 | **0.6.0**（[package.json](../../package.json)、[Tauri 配置](../../distros/desktop-tauri/tauri.conf.json)、[桌面 manifest](../../distros/desktop-tauri/Cargo.toml) 对齐） |
| Windows MSI 数值版本 | **0.6.0.20**，与桌面应用对应，独立于 CLI 和内核版本 |
| CLI / runtime / validation | **0.1.0 / 0.2.0 / 0.1.0**；分别见 [CLI](../../kernel/crates/oclive-cli/Cargo.toml)、[runtime](../../kernel/crates/oclive_kernel_runtime/Cargo.toml)、[validation](../../kernel/crates/oclive_validation/Cargo.toml) |
| 默认 HTTP API（`--api`） | `http://127.0.0.1:8420`（`GET /health` 公开探活；其余路由默认强制 `OCLIVE_API_TOKEN`） |
| 用户可见变更流水 | **[CHANGELOG.md](../../CHANGELOG.md)**（中文）· **[CHANGELOG.en.md](../../CHANGELOG.en.md)**（英文，与中文同步维护条目） |

---

## 交付面（本仓库 `oclivenewnew`）

- **2026-12-30 Chat Pro 0.6.0 发布准备**。根据 rc.19 标准账户验收反馈，修复 Ollama 自动地址恢复问题。Windows 安装包未签名，不含 Ollama 和模型权重，尚未公开发布。
- **2026-12-26 Chat Pro rc.19 内测候选**。rc.18 已验证标准账户重开后仍继承模型地址。rc.19 重点复测填回原文后确认发送、小窗断连详情、模型地址预览及自检入口。测试机仍未观察到安装器自然占用。

- **2026-12-18 Chat Pro rc.18 内测候选**。rc.17 已验证标准账户升级、历史回读和两种 WebView 清理选项。rc.18 集中复测模型地址、自检、断连恢复及窄窗显示。原安装向导的占用重试已在开发机受控环境验证，测试机自然占用仍未触发。

- **2026-12-17 Chat Pro rc.17 内测候选**。rc.16 标准用户实机走完 13 步，范围内 7 项通过 6 项。未自然出现文件占用，重试路径仍待跨机确认。rc.17 待复测 EXE 同路径升级、仅清理 WebView 数据、Ollama 地址选择和工作区窗口自适应。

- **2026-11-20 rc.15 标准用户回传与 rc.16 源码**。目标路径中的 rc.14 内核仍在运行，rc.15 安装写入部分文件后中止。rc.16 修正 EXE 升级预检、旧卸载器的执行位置和卸载路径登记清理。标准用户原路径升级、卸载和历史保留须以新候选的实装回传为准。

- **2026-11-14 rc.15 内测候选**。包含 `47b9a699` 的启动连接状态、模型超时诊断和聊天重试修复。开发机用真实 7B 模型通过缺库恢复后续聊、超时重试、默认场景首聊及跨对话记忆的隔离复测。本候选沿用未签名的内测交付方式，跨机结果按实际安装产物和测试机回传记录。

- **2026-11-13 rc.14 新机回传**。冻结 `f8df1533` 的 EXE 实装验收为 1 项通过、3 项失败、8 项未测。缺库时主动读取的错误详情通过。Windows 应用控制策略拦截了独立启动的桌面端、恢复原库后的内核重连和原路径卸载。后续卸载进程读取不到安装登记的原因仍待复现。MSI 已核对身份，实际安装待测。真实 7B 续聊和独立账户卸载也待测。

- **2026-11-09 rc.14 内测候选**。包含修复提交 `97f08db0` 的安装版手动重连修补。安装器、冻结提交及随包内核身份以本候选清单为准。新机优先复测原库恢复后的首次重连，侧栏预载时序与完整卸载仍待验。

- **2026-11-09 rc.13 新机回传**。冻结 `83cc1b12` 的 EXE 实装验收为 8 项通过、1 项失败、3 项未测。恢复历史后使用真实 7B 续聊与正常退出后重启均通过，40 个历史迁移文件与 rc.12 已交付字节一致。失败项是恢复数据库后的首次手动重连。侧栏预载前进入、完整卸载向导 U1 和独立账户卸载 U2 仍有待测步骤。MSI `0.6.0.13` 已核对身份，实装待测。

- **2026-11-07 rc.12 回传与源码续修**。回传记录为 8 项通过、1 项失败、1 项未测：原路径普通双击卸载、明确记忆首答及缺库保护通过，恢复历史后的最近对话续接失败；独立账户卸载 U2 仍未测。后续前端修补修正历史场景选择与角色库启动读取，见 [CHANGELOG](../../CHANGELOG.md)。新候选仍须验证恢复历史后续聊，原包结论与新源码验证分别记录。

- **2026-11-07 rc.12 内测候选**。收录 rc.11 回传后的卸载登记核对、长期记忆写入确认与启动探测修复。安装器、随包内核和实机复测范围按本轮冻结清单记录。

- **2026-11-06 rc.11 内测候选**。承接 rc.10 的 Windows 实机回传，调整 EXE 卸载登记与原卸载器的删除顺序，并保留卸载诊断日志。安装器身份与 U1、U2 复测按新候选的冻结清单记录。

- **2026-11-06 rc.10 内测候选**。收录 rc.9 回传后的卸载登记重试、明确回忆校验和缺库重连终态修补。安装器、随包内核与测试机用例按新候选的冻结清单核对。

- **2026-11-05 rc.9 内测候选**。收录显式记忆路由、历史库启动保护、桌面启动诊断与 EXE 卸载登记保护四项修补。安装器身份、开发机验证和测试机待验项随冻结清单交接。公开发布按正式门禁另行判定。

- **2026-11-05 rc.8 补测与源码修正**。测试机发现历史取回和跨对话事实回忆两项问题。显式记忆请求的默认路由修正已通过本机定向回归。历史问题的只读归档确认目标会话缺少 SQLite 记录，镜像仍在。本机隔离复现了缺库时静默建空库的行为，并验证了新启动保护。原机实际数据库路径与库文件变化原因尚待证实，归档历史恢复和新版安装验收仍待进行。下一候选以其冻结提交为准。

- **2026-11-03 rc.8 验收候选准备**：本轮修补升为独立桌面候选；仅版本清单与对应 MSI 映射调整，CLI / runtime / validation 版本不变。构建、正式 CI、安装核对与新机复测结果以新包随附清单为准；本页不预先宣称交付或验收完成。

- **2026-11-03 rc.7 实机反馈**：在一台已有 VC++ / WebView2 的独立 Windows 机器上，安装、本地 7B 聊天与重启续聊已跑通；16 项验收记录为 9 通过、5 失败、2 未测，完整验收未通过。角色图片、内部标记、身份显示、帮助 Esc 和日志读取的后续源码修补见 [CHANGELOG](../../CHANGELOG.md)，需要新候选安装版复测；当前桌面 rc.7 交付物保持原样。该机器不等于全新 Windows，缺依赖环境、旧数据升级和数据库恢复等未覆盖项不继承为通过。

- **本轮已确认的产品规则**：Chat Pro 只保留一个窗口，再次启动唤起原窗口；普通聊天的主动停止取消上游生成，保留已生成正文并标注“已停止”。源码实现与本地验证不代替下一候选安装版的实机验收。

- **2026-10-30 rc.3 内测候选**：本轮汇总角色工作区与后续可靠性修补，执行与发包边界见 [rc.3 波次](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/debt-marathon/waves/WAVE-20261030-CHATPRO-RC3.md)。桌面旧 rc.2 目录和 ZIP 已校验归档；新的安装器、随包内核与文档须绑定同一冻结提交，以 `PACKAGE-MANIFEST.txt` 和 `SHA256SUMS.txt` 核对本机交付物。未公开发行。

- **Chat Pro 内测候选**：默认角色库 → 当前角色运行空间，各角色最近对话分开，身份/关系、记录、模型与连接、分类设置、帮助与恢复为日常入口；使用说明见 [USER_MANUAL](USER_MANUAL.md)，旧壳和延后能力见 [MODULE_MAP §13.1](../../handoff/MODULE_MAP_AND_HANDOFF.md#chatpro-deferred-surfaces)。安装包不附带模型运行器或权重。
- **候选验收边界**。每个新候选须独立完成适用源码门禁、正式远端 CI、隔离安装与原生路径检查，具体结果按该候选的 SHA 和随包清单判定。已交付的 rc.14 无 Authenticode 签名。复测同一 Windows 应用控制策略前，需准备受目标机器信任的签名候选，并逐项核验安装产物。
- **运行时**：Tauri 桌面端、角色包导入、`process_message` 主链、六槽模块、目录 / Remote 插件、本地 HTTP `--api`，以及不启动 Tauri/HTTP 的稳定 Rust 进程内门面 **`oclive_kernel_host::OcliveKernel`**；架构见 [OCLIVE_ARCHITECTURE_OVERVIEW](OCLIVE_ARCHITECTURE_OVERVIEW.md)。
- **候选合入范围**：内部 workspace 解析、认证诊断脱敏与云端探测的保存/生命周期边界见 [首轮修补](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/debt-marathon/waves/WAVE-20261027-CHATPRO-ROUND-REVIEW.md#review-fixes)；角色/授权/插件/快照恢复见 [分批修补](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/debt-marathon/waves/WAVE-20261028-REVIEW-FIXES.md)，RPC/迁移/镜像顺序见 [Host 续接](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/debt-marathon/waves/WAVE-20261029-HOST-RELIABILITY.md)。各波次证据仍按其源码 SHA 阅读，旧 rc.2 包不自动包含这些改动。
- **内核工程**：里程碑 **K0–K5** 的代码路径已收口；进程内完整回合已验证。**P2（OTA / 远程日志等）** 与 **V-EMBED-01 的 Linux/ARM/真机、资源预算和长时 soak** 仍未完成；验收留痕见 [KERNEL_IMPLEMENTATION_PLAN.md](KERNEL_IMPLEMENTATION_PLAN.md) 与根目录 [AGENTS.md](../../AGENTS.md)。
- **产品级「首发」门槛**：以 [CONTRIBUTING](../../CONTRIBUTING.md)、CI workflow 与 [TECHNICAL_DEBT_INVENTORY](../../handoff/TECHNICAL_DEBT_INVENTORY.md) 为准。

---

## 姊妹仓与国际化

- **编写器** `oclive-pack-editor`、**VS Code 扩展** `oclive-vscode`、**插件市场站** `oclive-plugin-market`：通过角色包、插件契约与发行版 profile 协作；启动器已归档。
- **四仓 UI 文案双语基线**：见历史 [I18N_FOUR_REPO_BASELINE.md](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/archive/I18N_FOUR_REPO_BASELINE.md)。
- **创作者英文文档（`creator-docs-en/`）**：收尾范围与更新约定见 [creator-docs-en/README.md](../../creator-docs-en/README.md#documentation-bilingual-closure-baseline)（与中文 `creator-docs/` 对拍；路线图等长尾仍为中文）。

## 路线图与对齐习惯

| 需求 | 文档 |
|------|------|
| 按月愿景与阶段 | [../roadmap/VISION_ROADMAP_MONTHLY.md](../roadmap/VISION_ROADMAP_MONTHLY.md) |
| 体验向 backlog（试聊、市场等） | [../roadmap/BACKLOG_EXPERIENCE_AND_ECOSYSTEM.md](../roadmap/BACKLOG_EXPERIENCE_AND_ECOSYSTEM.md) |
| 当前工程债与冻结 | [TECHNICAL_DEBT_INVENTORY](../../handoff/TECHNICAL_DEBT_INVENTORY.md) |

发版或改契约前：根 [README.md](../../README.md) 中的 `npm run check` / `check:release` 与 CHANGELOG 双语更新。
