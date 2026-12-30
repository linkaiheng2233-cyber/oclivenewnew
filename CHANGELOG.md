# Changelog

> **English mirror**: [CHANGELOG.en.md](CHANGELOG.en.md) — 用户可见变更请与中英两份同步维护。

## [Unreleased]

### Fixed

- **Chat Pro 自动地址**。切回自动时会预览启动时继承的 Ollama 地址或本机默认地址。保存并重启后，之前手填的地址不会再变成自动值。
- **Chat Pro 备用短回复**。点击「填回原文」可编辑原问题，确认发送后才新增对话回合。已有草稿和原记录都会保留。
- **Chat Pro 模型设置**。区分预览地址和当前生效地址，可直接前往环境自检。小窗口中为输入区、错误详情和刷新按钮留出空间。

- **Chat Pro 模型地址**。模型页显示地址来源，可恢复自动选择。仅改模型时保留原有地址来源，自检和修复读取当前内核的地址。
- **Chat Pro 聊天窗口**。滚动角色列表时标题保持可见。展开长错误可滚动查看详情，恢复正常回复后自动收起对应提示。

- **Chat Pro 小窗口布局**。窄窗口中可按需展开角色面板。模型操作栏与表单分区，首次引导、提示和设置导航给聊天及输入留出空间。
- **Chat Pro 本地连接**。优先使用已保存的 Ollama 地址，未设置时依次采用启动环境与内置默认值。清空覆盖后恢复继承地址。重试冷却期间保留上次失败的原因。
- **Chat Pro EXE 维护**。卸载时可选的清理范围仅限当前用户的 WebView 数据。维护日志区分重试、完成和清理结果。

- **Chat Pro 的 Windows EXE 升级与卸载**。移除旧版前和写入新版前，安装器会检查目标路径里的主程序、内核和相关文件是否可替换。占用未解除时会提示具体文件并可重试。先卸载再安装时，升级器从临时目录运行旧卸载器，使它能够删除自己的原文件。正常卸载会清理本次安装的路径登记和空模型目录。

- **Chat Pro 启动连接状态**。先订阅内核连接事件，再读取状态。较早的探测结果不会覆盖更新的连接事件，内核就绪后角色库可自动加载最近对话。
- **Chat Pro 模型失败后的重试**。聊天页的提示和技术详情放在聊天区上方，发送按钮保持可点击。Ollama 流式请求超时时，技术详情会明确显示超时。
- **Chat Pro 的 Windows 启动诊断**。应用控制策略阻止内核进程启动（Win32 4551）时，启动或重连详情会说明拦截原因与可用版本的要求，同时保留原始错误和二进制路径。
- **Chat Pro 安装版手动重连**。恢复历史数据库后，手动重连使用和启动、自动恢复相同的随包内核定位。短探测确认本地服务未就绪后即可尝试启动内核。同一连接上的启动与重连依次执行，避免重复启动。
- **Chat Pro 恢复历史后的续聊**。最近记录按原有场景打开，读入成功后再切换聊天视图；角色加载时选出的空场景不再覆盖原记录。直接点击角色也会查询其实际历史场景，保留不同角色与未声明场景的归属校验。
- **Chat Pro 角色库启动与重连读取**。最近对话和存储统计等待内核就绪，连接恢复后重新读取；过期的后台响应不再覆盖新的列表。可选后台读取的短暂离线状态由连接指示统一呈现，用户主动操作失败仍保留诊断。
- **Chat Pro EXE 卸载登记**。卸载器从当前进程的用户注册表核对安装路径与版本，并在清理后验证登记已移除。归属无法核实时会保留安装，登记或文件清理失败时会保留原卸载器供重试。诊断记录两种注册表查询结果、卸载进程位数、安装包目标架构和脱敏账户指纹，写入 Windows 临时目录的 `OCLive-ChatPro-uninstall-*.log`。
- **Chat Pro 内核启动诊断**。连接状态会保留最近一次启动或重连失败的原因。帮助与恢复先展示概要，再提供可展开的脱敏详情。连不上已有内核且确认本地历史库缺失或为空时，重连直接返回启动故障，无需等完健康轮询。恢复连接后清除旧故障提示，聊天存储能力在内核就绪后读取，启动时的短暂离线提示由连接状态统一呈现。
- **Chat Pro 历史库启动保护**。默认目录仍有聊天镜像时，数据库缺失或为零字节会触发启动报错，保留镜像供恢复。桌面启动的内核将解析到的数据库路径与进程号写入本地诊断日志。
- **Chat Pro 回忆用户资料**。对明确询问本人资料且有一致记忆依据的请求，核对回复中的归属和完整内容。正确时保留角色原话，漏答或说错时用已核实的资料简短回答。这类流式回复在核对后显示，最近对话与旧记忆冲突时交给正常对话处理。
- **Chat Pro 显式记忆请求**。对能从原话核对的单条本人资料，长期记忆保留原始归属和细节。成功提交后才显示「我记住了」，流式发送也等待最终结果。写入仍遵守角色记忆策略。普通闲聊继续使用原有轻量策略。
- **Chat Pro rc.8 验收候选**：将本轮新机反馈修补收拢为独立候选，Windows MSI 映射至 `0.6.0.8`。源码、安装器与随包内核按冻结提交核对；rc.7 的实机结论不转移为 rc.8 通过，仍须重测原问题、单窗口与停止后保留正文。
- **Chat Pro 单窗口与停止生成（源码）**：再次启动会唤起已有窗口，不再启动第二个桌面内核。普通聊天的“停止”现在取消上游生成，保存已生成正文并标注“已停止”；重开对话与同请求恢复保留该结果，不会替换成连接失败的兜底回复。已开始的保存过程完整结束，意外传输断连仍走原有回执恢复。
- **Ollama 地址保存即生效**：修正模型列表已切换到新地址、实际聊天仍调用启动时旧地址的问题。已保存地址同步到共享聊天客户端；新请求使用新地址，旧请求保留原连接和代理策略。
- **异步执行器补丁**：将刚被上游撤回的 `async-executor 1.14.0` 更新至 `1.14.1`，修补执行器销毁时唤醒导致的释放后访问；未扩大依赖升级或审计忽略范围。
- **新机验收后续修补（源码，待安装版复测）**：角色图片直接通过受限字节接口加载，角色资源与日志的边界检查使用真实目录身份，仍拒绝目录越界与符号链接逃逸。日志读取失败不再显示为“没有日志”。流式和最终回复会清除孤立的内部 `[/EMO]` 闭合标记，同时保留代码引用；新回合的历史和最近对话标题使用同一清洗结果。身份选择在控件卸载重挂和角色快速切换后继续更新，帮助窗口失去内部焦点时仍优先接收 Esc 并返回原入口。此源码修补不改变已交付 rc.7 安装包。
- **异步导入焦点**：原生文件选择或包预检使触发按钮失焦后，取消同名冲突确认与按 Esc 仍能返回原导入按钮；归档与目录导入、默认与 Win98 主题共同覆盖。
- **Chat Pro 配置与恢复交互**：模型列表按当前地址和请求展示状态，读取配置失败可在原窗口重试；未读取当前角色设置时不接受保存。帮助显示在设置和模型窗口上方，返回时保留输入与焦点，短窗口中的保存区保持可见。
- **输入与快速操作**：中文输入法确认不再触发发送；回复到达时尊重正在操作的对话框，旧窗口的读取失败不干扰新窗口。Esc 可取消尚未加载的设置或模型窗口，嵌套帮助只关闭当前层。
- **角色包导入防重**：文件选择、检查、安装和刷新期间避免重复启动；冲突确认保留原选择并默认聚焦取消，进度持续到本次刷新结束。共享 Theatre 入口同步保护导入目标。桌面候选版为 `0.6.0-rc.7`，MSI 为 `0.6.0.7`；新 Windows 验收结果须单独记录。

- **迁移恢复等待连接完全退出**：不再把 SQLx 连接池关闭返回直接当作文件已可恢复；在总计 10 秒内确认池内连接已全部退出，再恢复备份。持续占用时跳过文件替换，保留数据库、备份、原迁移错误和具体诊断。桌面修补候选为 `0.6.0-rc.5`，MSI 为 `0.6.0.5`。
- **Windows 迁移恢复的待删除文件**：连接关闭后，WAL/SHM 仍可能等待最后一个句柄释放，并返回“拒绝访问”。仅对这两项附属文件删除增加有界等待；备份读取和主库复制不扩大错误重试，持续占用与权限拒绝仍报告失败，保留原迁移原因和备份。
- **迁移恢复不阻塞运行时**：备份恢复和诊断文件写入在阻塞工作线程执行，等待短暂文件占用时允许当前线程 Tokio 完成连接释放；保留原迁移错误、恢复结果和持久占用的失败边界。
- **Host 运行与存储可靠性**：当前线程 Tokio 中的同步 RPC 提前返回可诊断错误；迁移失败保留原始原因、备份恢复结果和诊断文件写入失败，恢复中的 Windows 短暂文件占用允许有上限重试。聊天镜像排队后从 SQLite 重建，通过唯一临时文件原子替换；取消中的文件 IO 与关联删除保持顺序，避免旧后台消息覆盖较新的镜像。
- **角色与授权失败保护**：覆盖导入先复制校验再替换，并拒绝目录源目标重叠；删除通过暂存目录与数据库恢复标记区分提交前恢复、提交后清理。授权/撤销只有完整落盘成功才更新内存，写入失败保留原状态。
- **插件输入边界**：修正 RPC userinfo 冒充 loopback，禁止本机 RPC 跟随重定向；资产拒绝链接逃逸，角色 ZIP 加入条目及实际展开预算；网页安装先展示安全来源并确认，不再把链接请求当作安装同意。可信作者签名与完整 manifest 预审仍未完成。
- **界面恢复与后台快照**：轮询复用认证原生入口，并拒绝过期角色/场景/轮次结果；渲染异常提供区域/根恢复卡片并记录脱敏诊断。停止接收保留本地提示，不冒充服务端取消、不自动重发、不写入伪造回复。
- **文档入口**：修正首例人设文件、兼容说明中的旧版本快照、代码锚点及 OOCP 工作目录；当前版本回链现状 SSOT。以上是未发布源码差量，已有 rc.2 安装包不自动更新。

- **Chat Pro 干净源码安装**：修正私有 workspace 包的内部版本引用，避免预发布版在 `npm ci` 时错误地向 registry 查找旧版内部包；同步 lock，未升级第三方依赖。
- **Chat Pro 云端连接测试**：修改地址、模型或密钥后须先保存再测试，面板明确说明未保存状态。关闭面板、切换角色或编辑配置后，忽略旧探测结果；旧请求不再覆盖新提示或新请求的忙碌状态。保存期间的新输入保留，连通性失败仍与配置保存结果分别报告。
- **诊断认证信息脱敏**：复制、导出与界面显示统一遮盖完整的 Basic/Bearer 和带引号认证值，保留相邻报错上下文，空认证头不再吞掉下一条日志。
- **Chat Pro 提醒、角色预览与滚动体验**：报错提示统一状态标识、概要和折叠详情，支持手动复制脱敏信息与直达帮助，剪贴板不可用时可手动选择；警告不再按红色错误显示，通知不再叠套边框。角色库使用现有立绘的局部裁切预览与角色首字缺图回退，运行空间仍保留完整立绘。统一主要页面的原生滚动条，改善辨识与拖动宽度，支持角色库键盘翻页，并保持深色和 Win98 外观。
- **Chat Pro 交互与阅读体验**：统一常用面板的叉号关闭按钮、点击区、提示和焦点反馈；模型弹窗不再显示文字“关闭”。补齐条件挂载与卸载时的焦点恢复，模型/帮助/快捷键等模态可限制 Tab 范围。角色库将刷新与导入集中排列，提升说明文字的字号、行距和卡片层级；新增短促局部反馈与面板进入效果，减少动态效果偏好和 Win98 保持直接反馈，不改变保存、聊天或模型调用语义。
- **Chat Pro Win98 彩蛋适配角色中心界面**：统一角色库、导航、聊天工作区、首次模型引导、分类设置及帮助与恢复的经典方形边框、按钮和滚动条；关闭皮肤恢复默认外观，保持对话与配置。串行处理原生标题栏装饰请求并忽略过期请求，修复启动或快速切换时装饰状态可能倒置的问题。补充按键触发、设置关闭、刷新保持、窄窗口及标题栏调用回归。
- **Chat Pro 发布候选版**：修复安装版的启动、模型故障提示及角色身份/关系持久化路径；安装版角色、插件及桌面辅助状态使用应用数据目录，只补充缺失的内置包，不覆盖用户已有包。聊天流不再短暂展示内部情绪元数据。立绘和情绪文字同步更新，缺图与旧角色包保持回退。独立对话只分离聊天记录，角色记忆与关系仍延续。
- **供应链：清理 10 条新披露的漏洞级命中**：`quinn-proto` 0.11.17 → **0.11.19**（RUSTSEC-2026-0338 / 0340 / 0343）、`rustls` 0.23.45 → **0.23.46**（RUSTSEC-2026-0346 / 0347 / 0348 / 0349）、`zip` 2.4.2 → **9.0.5**（RUSTSEC-2026-0367 / 0368 / 0369，其中一条 9.1 critical），`cargo audit` 恢复为**漏洞级 0**、`cargo deny check licenses bans` 通过，**未新增任何 ignore**。`zip` 是 `oclive-cli` / `oclive_kernel_host` / `oclivenewnew-tauri` 的直接依赖；9.x 把 `ZipFile::name()` 从 `&str` 改为 `Result<Cow<'_, str>, ZipError>`（同为路径安全加固），`role_pack` 3 处与 `lora_adapters` 2 处读取改为把非法条目名映射到既有错误形态，未放宽任何路径校验。压缩后端保持 flate2 `rust_backend`（不引入 `zlib-rs`），因此 `oclive-cli` 的 gzip 发布产物与既有 zip 写入的压缩实现不变；代价是每个直接依赖 `zip` 的 crate 需同时声明 `flate2`，否则单独构建会因缺后端而失败。三条 `zip` 公告均针对本仓从未调用的 `extract()`。台账见 [creator-docs/security/KNOWN_VULNERABILITIES.md](creator-docs/security/KNOWN_VULNERABILITIES.md)。
- **明确文本任务与防复读规则的冲突**：内置普通/分段 Prompt 的共用动态尾部明确允许用户主动要求的复述、总结、改写与引用，要求保留主体、否定、限定和条件；日常聊天仍避免机械复读，事实、权限与安全边界不变。同步收紧末尾的去重检查，不再一律禁止成品与原文相同。未新增任务识别器、模型调用或公共接口；模型实际遵循情况仍须真实复验。

### Added

- **Chat Pro 侧栏头像与明暗快捷切换**：左侧角色小框使用角色包现有立绘的局部裁切，缺图回退角色首字，窄窗口仍保留图片。右上角新增太阳/月亮开关，一次切换明暗并记住偏好；与设置、系统主题和缩放共享状态，避免打开设置时回到旧外观。Win98 保持独立经典配色，快捷开关提示先关闭皮肤。
- **Chat Pro 动漫功能图标**：为角色库、模型连接、应用设置和帮助恢复增加统一的沐沐插画，复用到面板标题、首次引导和空状态；保留文字标签与简洁的关闭/分类图标，支持透明背景、响应式尺寸、加载失败回退和减少动态效果，兼容默认、深色及 Win98 外观。
- **Chat Pro 角色中心工作区**：以角色包为入口的角色库、各角色最近对话、分类设置和帮助与恢复日志界面；默认聚焦聊天，延后能力收起，旧启用状态保留管理出口。安装包不捆绑模型权重，首次引导选择本地 GGUF/Ollama 或云端 API；可稍后配置，已有连接保持兼容。当前候选版本、已验与未验范围只见[项目现状](creator-docs/getting-started/PROJECT_CURRENT_STATUS.md)，不把本地内测等同于公开发布。
- **CP-B3-ALL P：内置 Prompt 的共享连接核心**：`oclive_kernel_runtime` 的 `domain/base_prompt.rs` 新增 `concat_prepared_text` 与 `assemble_literal_material`，`prompt_builder` 的准备块（`prepare_prompt_blocks`/`build_prompt`）、`PromptSegments::full()` 与 `BuiltinPromptAssembler` 的 Base 入口改为共用同一连接规则。改前五组输入（含 CRLF、U+3000、空世界观、锚点轮）的逐字节摘要复算不变，产品布局、segments 边界与 `stable_len`、门控行为均未变；`requirements` 非空仍为 `Unsupported`，Base 入口对材料逐字、保序、保重复。此单元是字节等价重构，不是新的 Prompt 能力。
- **CP-B3-ALL M：内置 Memory 按当次检索需求选择（有限产品差异）**：新增 `oclive_kernel_runtime::domain::query_memory::QueryMemoryRetrieval`，以一个**模块私有**的选择核心同时承担 Host 端口（`MemoryRetrieval`）与 Base 视图（`MemoryBase`）；该核心与其词项 helper 不是公开 API（公开面只有模块、类型与必要 trait impl）。参考 Host 的 `plugin_backends.memory = builtin` 私有工厂改绑该实现。规则是机械关键词匹配（Unicode 小写、按非字母数字分段、非 ASCII 段取相邻标量二元组），命中的**原件**才进入既有加权排序与 `limit`；无命中时保留原全候选加权选择，作为 Host 兼容回落、不算 Base 命中。原件的 id/权重/时间/scene/mention/`accessed_at` 全部保留，不写库、不更新 `accessed_at`、不做语义理解；已知误报（公共子串）与漏报（改写后无共同词）如实登记。这是本批**已批准的最小产品行为变化**之一。
- **CP-B3-ALL A：内置 Agent 的共享真实执行与 Base 报告**：从 `BuiltinReActAgent::process` 抽出唯一执行核心 `execute_react`（loop 上限 3、function-calling schema、prompt 文本、模型来源、工具调用顺序、trace 保存与 40 条裁剪、fallback 文本、`handled`/空 reply、工具失败后继续、发现/模型 `Err` 传播、权限拒绝与回落策略全部保留），legacy 入口与新增的 crate-private `HostAgentBaseView` 共用它。核心只接受一个**私有的四字段借用视图**（消息/模型/角色/session），Base 路径因此不构造 `AgentInput`，也不会经 `AgentInput::default()` 带入人格向量、关系状态、好感、场景或协议版本等默认领域事实。Base 报告从真实分支事实构建：空任务/无可用工具报"未承接"，最终回答只报"生成了回答"及其内容，无 function call 或循环耗尽只报已观察到的过程与结果；不从 `handled`、reply 空否或关键词反推；它不提供稳定的 Base 机器状态协议，授权、完成或外部效果不得仅由报告关键词推出。非空 `context` 在执行前 `Unsupported`（不替旧 loop 发明上下文执行方式）。产品输出、调用序列与持久化未变；**没有产品消费者读取该报告**。
- **CP-B3-ALL E：内置 Event 同次生成的叙述与数值双投影（有限产品差异）**：`domain/event_impact_ai.rs` 的同一模型请求新增私有 JSON 成员 `analysis`（非空白字符串或显式 `null`）与相应任务说明（要求描述事件及其意义/可能影响，并区分陈述、否定、条件、计划、引述与主体）。一次 `generate_tag`、同一份共享解析结果、一套既有后处理同时产出既有数值 `EventImpactEstimate` 与叙述 `Result<Option<String>, BaseCallError>`（crate-private `EventImpactCore`），产品数值入口与新增 crate-private `HostEventBaseView` 分别读取两个投影；"同一份解析结果"指的是两个投影不各自解码，不是说 JSON 解析只尝试一次（该解码先直接解析、失败再走既有宽松提取）。分支口径：非空白字符串=Some 原文；显式 null=None；缺失/空白/错误类型=Failed（不伪装成 None）；响应不可按旧约定解析=原规则回落 + Failed；模型 `Err`=原规则回落 + 保留类型化原因（不按文案分类）；门控禁止模型=原 rules-only 行为、0 次生成 + Unsupported。非空 `context` 经独立、可辨小节真实进入同一次 prompt（legacy 调用不凭空新增）。**同一 prompt 的改变可能改变真实模型的数值与失败率**，这是本批已批准的产品变化；离线只能证明相同响应字段的解析与后处理兼容。叙述不自动进主 Prompt、不写回领域、不落库、不加 DTO/wire 字段，B2 的 `LlmEventAnalyzer` 未改动；**没有产品消费者读取该叙述**。
- **CP-B3-C2 内置 Emotion 具体实现的 Base 能力**：`oclive_kernel_runtime` 的内置情绪分析具体类型 `BuiltinUserEmotionAnalyzer`（参考 Host 为 `plugin_backends.emotion = builtin` 注册的类型）新增 `EmotionBase` 实现，与 `KeywordEmotionBase` 共用同一私有 Base 路径，两者都在同一个 crate 内词表分析入口完成单次 `analyze` 后各自投影。七维结果、`neutral` 兼容回退、Host 装配与产品行为不变；产品仍只经 `dyn UserEmotionAnalyzer` 消费七维，不读取 Base 报告。两个入口各自调用即两次分析，不构成单次调用双结果；`none`/Remote/Directory 未接入 Base。两个 trait 的同名 `analyze` 需显式消歧（示例与测试使用 UFCS/trait object），仓库内编译已核对，但不承诺所有第三方导入组合零源码影响。此条为附加的公开可见能力（新增 trait 实现），不代表 Emotion 全量迁移或已发布。
- **Runtime Event Stream Stage A.2.2.2-R6 私聊/无历史能力失败关闭策略证据**：新增 synthetic-only、网络无依赖的恢复策略探针，固定 `attempting` 且 provider locator 未落盘时的 9 场景裁决矩阵。OneBot v11 标准、私聊目标、未登记扩展、profile 作用域不匹配、历史不可用/未查询、零候选或多候选一律保持 `manual_reconciliation_required`，禁止自动重发、换宿主、推进 checkpoint 或产生 `delivered`；只有已登记的 NapCat 群历史 profile 得到唯一精确本账号候选时，才允许把 locator 作为后续显式对账候选加密落盘，该裁决本身仍不授权撤回。13/13 Node 测试及版本化脱敏夹具通过；这只冻结失败关闭策略，不等于私聊自动恢复、通用 OneBot 恢复、宿主密钥托管、多宿主协调、Production adapter/store 或 Production Stream。
- **Runtime Event Stream Stage A.2.2.2-R5 单宿主跨进程 Output owner lease/fencing 合成证据**：新增 synthetic-only、默认拒绝、仅限 loopback stub 的独立 SQLite 探针。`BEGIN IMMEDIATE` 串行化 claim，revision CAS 与递增 lease epoch 阻止旧 owner 在发送前或完成回报时越权；两个进程并发时只有一个进程发送。仅 `leased` 且尚未进入副作用的过期记录可被接管，一旦 `attempting` 已在发送前持久化，owner 退出后也禁止自动 failover/retry，只能进入人工对账。6/6 Node 测试和版本化脱敏夹具通过；该证据未连接真实 QQ，不等于多宿主协调、provider 侧 fencing、SIGKILL/断电、宿主密钥恢复、Production adapter/store 或 Production Stream。
- **Runtime Event Stream Stage A.2.2.2-R4 provider ACK→locator 落盘窗口恢复样本**：私有存储探针新增默认拒绝、仅限 loopback 群目标的 `prepare-crash` / `recover-unpersisted` 模式。故障注入在完整发送 ACK 后、provider locator 写入前执行受控非零退出；恢复进程只使用 NapCat 的 go-cqhttp 兼容 `get_group_msg_history` 扩展，在目标、正文与本账号标记全部精确且候选唯一时才先加密落盘 locator、再执行一次撤回。R3/R4 探针套件总计 8 条合成测试，覆盖唯一/零/多候选、历史不可用、撤回不确定和禁止重复撤回；真实样本恢复并撤回成功，群历史复核无残留。该证据不等于 SIGKILL/断电，不适用于私聊或通用 OneBot，宿主级密钥恢复、owner lease/fencing、Production adapter/store 与 Production Stream 仍未实现。
- **Runtime Event Stream Stage A.2.2.2-R3 加密私有恢复存储与跨进程对账样本**：新增默认拒绝、仅限 loopback 的双阶段开发探针。`prepare` 在发送前先原子写入 AES-256-GCM 加密状态，并在完整 ACK 后只以密文保存目标、固定正文和 provider locator；独立 Node 进程退出后，`reconcile` 使用另一次精确确认执行唯一一次撤回，成功后以不含密文的墓碑替换记录。4 条合成测试覆盖双进程恢复、错误密钥前置拒绝、撤回不确定时保留密文和零自动重试；真实样本取得一次发送/撤回 ACK，群历史复核无残留。该探针不是 Production store，仍未关闭 provider 已接收至 locator 落盘的崩溃窗口、宿主级密钥恢复、owner lease/fencing 或 Production Stream。
- **Runtime Event Stream Stage A.2.2.2-R2 真实提交后超时与显式对账样本**：新增默认拒绝、仅限 loopback、须三重精确确认的进程内响应截断探针。真实样本只向上游发送一次固定群探针；客户端在 1,200ms 后进入 `delivery_uncertain`，上游实际取得完整发送 ACK，探针不重试也不自行撤回，随后才执行一次预先显式授权的对账撤回并取得成功 ACK。版本化证据不含账号、群号、端点、正文、token 或平台消息 ID；定位符只短暂存在进程内存，因此适配器私有持久 store、重启后人工对账、owner lease/fencing 与 Production Stream 仍未实现。
- **Runtime Event Stream Stage A.2.2.2-R1 首个真实 OneBot ACK 样本**：受控探针已在 loopback NapCat 4.18.19、专用 QQ 测试账号与测试群上完成一次同步群发送和一次撤回，两步均取得完整成功 ACK，自动重试为 0。版本化脱敏夹具不含账号、群号、端点、正文、token 或平台消息 ID；R1 当时不含真实超时与对账，且适配器私有 store、owner lease/fencing 与 Production Stream 至今仍未实现，技术债继续保持 OPEN。
- **Runtime Event Stream Stage A.2.2.2-R0 OneBot 实机探针**：新增独立开发者命令，在精确确认短语、测试目标与 Bearer token 齐全后才允许执行 OneBot v11 同步发送并立即撤回；默认仅接受字面 loopback，远程端点须 HTTPS 和显式 `--allow-remote`。探针不自动重试，只把脱敏结果写入 Git 忽略的 `target/`，本次提交未连接真实 OneBot 或 QQ 账号。
- **Runtime Event Stream Stage A.2.2.1 OneBot v11 协议评审合同**：新增钉住上游提交的 9 场景 QQ 文本输出夹具，冻结同步 ACK、`delivery_uncertain`、禁止不确定投递自动重试/换宿主、最小回执、撤回非擦除、适配器私有加密字段和单发送所有者/fencing 边界；夹具明确声明未启动 OneBot、未登录 QQ、未执行真实发送或撤回。
- **Runtime Event Stream Stage A.2.1 设计评审合同**：新增版本化夹具，以现有 Tauri/HTTP/Library/主动 ingress/目录 Event 桥代码为证据，冻结独立 Production Stream SQLite、主库 producer outbox、消费者 inbox、adapter ACK、来源幂等、普通保留 tombstone 和 Session 隐私删除顺序；夹具显式保持 runtime disabled，并列出真实外部输出与多宿主证据缺口。
- **Runtime Event Stream Stage A.1 纯契约原型**：`oclive_kernel_types` 新增类型化外层事件记录、宿主 Session 分区绑定、无影响权重的 consumer 登记、checkpoint/lease 状态和 delivery 结果 DTO，并以 14 场景版本化参考模型固定至少一次消费中的成功、重复、重试、过期 lease、CAS 冲突、阻塞和禁用语义。
- **稳定角色内核进程内接口**：`oclive_kernel_host` 新增 `OcliveKernelConfig`、`OcliveKernelBuilder` 与 `OcliveKernel`，为可信 Rust 宿主提供角色 load/list/info、完整与流式回合、可信 `TurnOrigin`、Event Ring 注册/主动回合/诊断、文件 SQLite 持久化和显式关闭；HTTP、Tauri 与 library 继续复用同一 `AppState` / `process_message` 编排。
- **可运行的 library 脚手架**：`oclive-cli init --project-type library --kernel-source` 现在链接 host/contracts/runtime/types 并直接重导出稳定角色内核门面；生成说明包含最小完整回合示例，真实生成工程已纳入独立 `cargo check` 回归。

### Compatibility

- **CP-B3-ALL 四单元的兼容边界**：P 是字节等价重构；M 与 E 是已批准的最小产品差异（Memory 命中时按当次需求筛选原件、Event 同次 prompt 增加 `analysis` 成员与叙述要求），A 的产品输出与调用序列未变。本批新增的 Base 视图/实现（Prompt 的附加 Base impl、`QueryMemoryRetrieval`、crate-private 的 Agent/Event 请求绑定视图）**都没有产品消费者读取 Base 结果**：参考 Host 仍绑定 `Arc<dyn AgentProvider>` / `Arc<dyn EventEstimator>` 并只读旧端口。本批是本地实现与离线验证：真实模型/HTTP/流式、完整 `AppState` 与整回合、数据库迁移、桌面与前端消费者均未验证，也不构成这些路径的产品承诺。
- **Event Stream 仍未接入运行时**：Stage A.1/A.2.1/A.2.2.1 与 A.2.2.2-R0～R6 只增加 Rust 源码级 DTO、测试模型、设计/协议/脱敏实测夹具和显式开发者探针；R1～R4 的真实 ACK/恢复样本、R5 的 synthetic-only 本地 lease SQLite 与 R6 的网络无依赖失败关闭矩阵都不等于生产 QQ 适配器或 Production store。仍没有 Stream/outbox/inbox 数据库迁移、读取 API、consumer loop、Replay、Prompt/主动回复输入或第二套 `process_message`，B0 Trace-only 仍默认关闭且行为中性。
- **纯新增 Rust 源码级门面**：未改变角色包 schema、HTTP/Tauri wire、数据库迁移或 Event Ring 权威语义；这不是稳定 C ABI。Linux/ARM 真机、资源预算与长时硬件验证仍由 `V-EMBED-01` 跟踪。

## [0.6.0-rc.3] - 2026-10-30

### Changed

- **本地内测候选**：汇总角色工作区前端与后续可靠性修补，提供 Windows x64 安装器及不含运行器/模型权重的内测包；桌面旧 rc.2 校验归档。实际交付与验证口径见 [PROJECT_CURRENT_STATUS](creator-docs/getting-started/PROJECT_CURRENT_STATUS.md)。

### Compatibility

- 桌面 SemVer 为 `0.6.0-rc.3`，MSI 数值为 `0.6.0.3`；CLI、内核与角色包契约版本不联动。候选包未签名，公开发行和全新 Windows 验收分别核对；附带的可选旧编写器明确保留原版本与来源。

## [0.5.2] - 2026-08-24

### Changed

- **ChatPro 应用图标体系**：桌面图标改为苹果式连续圆角底板，使用固定灰白棋盘格承载“左侧平滑插画 / 右侧像素赛博”角色形象；图形占用率提高到约 97%，并同步生成 PNG、ICO、ICNS 与 Windows 商店尺寸，圆角外保持真实透明。
- **示例角色表现收敛**：继续优化社区示例角色的人设表达、关系边界和安全护栏，使角色口吻更鲜明，同时不改变角色包 schema 或运行时兼容线。

### Fixed

- **快速轮次情绪与立绘状态**：快速连续对话中的短期情绪会按轮次衰减，气泡情绪与立绘情绪分开维护，避免角色长期卡在“开心”等单一立绘。

### Compatibility

- **无破坏性契约变化**：角色包格式、内核 API、数据库迁移和插件协议均未升版；现有 0.5.x 角色包继续兼容。

## [0.5.1] - 2026-08-22

### Added

- **安装自修复与结构化支持报告**：设置页新增保守型安装修复入口，同时随 MSI/NSIS 安装包发布独立 `Repair-AILiveChatPro.cmd` / `.ps1`。修复器会检查角色、目录插件、应用数据目录与 Ollama 连通性，按范围、类别、严重级别和稳定错误码汇总全部问题并保存 JSON 报告；只补齐缺失资源和目录，不删除用户角色、插件、聊天或设置。

### Fixed

- **桌面发行资源闭环**：正式构建会从受控源目录重新装配 7 个生产插件，并同时打包角色、支持脚本和内核资源；修复 NSIS 安装布局下角色目录定位与“插件目录未找到/未扫描”问题。生成的插件副本不再纳入版本控制，避免构建后出现陈旧资源和幽灵差异。
- **角色立绘显示与真实回归**：Tauri 图片 CSP 明确允许角色立绘使用的 `blob:` / `data:` / asset 来源，并新增角色详情挂载测试和发行资源 E2E 断言，防止“配置已保存但界面未真实显示”。
- **Windows 后台进程体验**：内核 sidecar、目录插件、MCP stdio、llama-server、Git 安装辅助和 NVIDIA 探测统一使用无窗口子进程标志，不再在日常使用中反复弹出终端窗口。

### Compatibility

- **无破坏性契约变化**：角色包 schema、内核 API 与数据库迁移版本保持不变；0.5.x 角色包与编写器继续兼容。

## [0.5.0] - 2026-08-20

### Added

- **A.I.Live Chat Pro 0.5.0 内测首发阵容**：桌面安装器、窗口与发行版展示名统一为 `A.I.Live Chat Pro`；整体内核与技术叙事继续使用“A.I.Live—角色动脉织机”。新增 `claude`、`gpt-dragon`、`nailong` 三个社区创作、非官方角色包并纳入 Git 与桌面发行资源；仓库名、内部协议和应用标识符保持兼容。

- **角色包回复模式独立通道 v1**：新增 `reply_mode` 侧通道，v1 支持 `single` 与 `burst`；角色包 `config.json` 可配置段数、分隔符（默认 `+++`）、段间展示延迟与流式策略。宿主在 `post_llm` 之后按独立行分隔符切分并剥离标记，一条助手消息落库并携带 `reply_segments` 元数据，前端按段渲染多个气泡并延迟展示，语音朗读拼接正文。AN-94 角色包开启双发模式并更新人设与质量锚点；模型漏分隔符时优雅回退为单段，撤回、删除与重新生成仍按一轮整体处理。

- **领域感知 CI Stage 3.1 开发期落地**：安全的草稿 PR 现按受信影响计划选择既有 job，并使用不能满足 main 分支保护的 `ci-draft-gate`；转为 ready 会在当前提交重新触发，除已有真实证据的纯文档 Canary 外仍跑全量正式 `ci-gate`，Push、高风险/未知路径、warning 与规划异常继续 fail-safe 全量。Git changed path 改为 NUL 分隔端到端传输，中文角色路径不再因 Git 引号/八进制转义误回退。每次全量 run 自动上传保留 90 天的同 workflow SHA Compare 证据，选择性 run 明确为非权威执行样本；影子语料扩为 20 场景（17 targeted / 3 fail-safe），覆盖 Unicode、混合域与 merge 策略。

- **Scaffold Package v1、受限生成与 CLI 命令面收口**：新增独立 `oclive_scaffold` 契约 crate、严格 JSON Schema、project/user/official 本地发现、可配置优先级、版本拒绝、来源与 SHA-256 锁定、路径逃逸检查和原子 `.oclive/scaffold.lock.json`；四个官方兜底包只描述现有生成器。Stage 2B 新增 `oclive scaffold generate`，只物化摘要固定的本地声明式 text/copy 文件到全新目录，要求精确 lock、逐次不可信确认、`project.write` 声明、事务式落位和不含变量值的 provenance；dry-run 零写入，官方 builtin 只返回领域命令委托。它仍不联网、不执行第三方 command/script/hook、不解析组合，且硬拒绝 `ci.*` 能力与第三方 `com.oclive.*` 命名空间。默认帮助收口为 15 个稳定入口，10 个试验命令与旧工程归档 `template` 保持可调用但隐藏；领域感知 CI 新增独立 `oclive.scaffold` 模块并只向 `oclive.cli` 传播影响。
- **领域感知 CI Stage 1 影子规划基础**：新增严格版本化的 `oclive.module.json`、中央影响图与受信验证目录，并由纯 Rust 规划器以“路径定位直接模块 + 语义影响闭包”生成稳定、可解释的 `plan.json`；未知路径、损坏描述、未知 required 扩展及中央高风险规则均 fail-safe 到当前策略全量。`oclive ci plan/explain` 支持 Git diff、显式路径和 Markdown 摘要；Stage 1 最初只上传 Job Summary/artifact 且不跳 job，现行执行边界已演进为上方 Stage 3.1。脚手架仍只负责生成/预检相同元数据。
- **统一资源协调器、候选计划与适配器注册表**：桌面 Host 以单一协调器汇总 NVIDIA 显存、系统 RAM、CPU 拓扑、优先级、原子预留与租约诊断，并通过 HostProfile 表达安全余量、排队/老化策略、自动抢占开关和有限调度意图；托管 `llama-server`、外部 Ollama 活动、performance 活动观察器和官方 CosyVoice2 已接入 Resource Adapter Registry。资源诊断 v5 会区分控制权、注册来源、adapter-local 档位、驻留能力、生命周期动作和当前 `profile_id`，并从实时状态编译带版本、容量判断、建议转换与回滚信息的只读候选计划。Performance llama 已提供 `gpu_full`、`gpu_balanced`、`cpu_compatibility` 三个真实运行档，分别改变 `llama-server --n-gpu-layers`，准入不足时按档位降级。统一准入队列支持优先级、公平老化、超时与取消清理；自动抢占仅作用于低优先级、明确声明可逆抢占动作且具有精确授权的 managed 适配器，并逆序恢复。宿主还提供所有者命名空间约束的第三方 Resource Adapter/Controller 进程内注册端口，以及 `render` / `compute` / `hybrid` 资源描述；目录 manifest 自动注册和实际 bundled Live2D runtime 尚未实现。蓝图与角色包仍只声明能力和理想配置，不直接支配物理资源。
- **Stable v4 蓝图扩展外壳**：`pipeline.ocblueprint` 新增严格、最小的 `extensions` 声明与安全外置 JSON 载荷，v4 作为 v2 的 Stable 后继并明确不继承冻结的 v3 双核字段。Host、CLI、doctor、插件槽位写回与角色包编写器均按 v2/v3/v4 精确分派；未知版本不再回落 v2。可选扩展会无损保留但暂不执行，必需扩展在 Capability Registry 落地前阻止角色激活；编写器新建包默认 v4，CLI 新增 `pack create --format-blueprint-v4`，旧 v2 保持兼容且不自动改写。
- **llama.cpp LoRA GGUF 本地闭环**：Chat Pro 与 AI Theater 共用的“本地模型设置”现可导入原始 LoRA GGUF 或 `.ocadapter` v1；内核校验 ZIP 路径/大小、SHA-256、GGUF adapter 元数据与基础模型 architecture，采用暂存+原子替换管理本地副本，并以托管 `llama-server --lora` 启用。独立完整基座可用同名 `.ocmodel.json` 声明来源与成人分级；基座与 LoRA 不固定绑定，可自由选择通过兼容性验证的组合。成人基座和适配器均要求显式确认，切换基座会自动停用旧 LoRA，防止相同架构的错误适配器或消融 LoRA 串入新组合。启用失败恢复此前数据库、环境和进程选择；Hugging Face/PEFT 明确留给后续独立转换插件。
- **DeepSeek 拟人示例角色包**：新增社区创作、非官方的 `deepseek` Portable Core 角色包，包含核心人设、空的只读记忆种子、三种用户身份、认知边界、默认场景与七张透明立绘；该角色包不代表 DeepSeek 官方授权或背书。
- **Persona / Memory 跨发行版独立迁移**：新增 `.ocpersona` 与 `.ocmemory` JSON v1 契约、共享校验和桌面宿主导入导出 API；角色包可选 `memory_seed.json` 作为创作者只读初始记忆。Persona 导入只恢复可变人设且不得覆盖核心人设；Memory 使用合并导入，明确排除聊天记录、短期记忆缓存与临时局面状态。内置角色包、Robot Soul 示例与 CLI 新建/初始化脚手架已统一生成该 seed 容器。
- **Chat Pro 成人角色扩展 v1**：角色包可选根文件 `adult_extension.json` 与 Portable Core 基础内容分离；Chat Pro 提供本机成年确认、全局与分角色两级开关、导入提示、独立管理页、结构化角色对话/静音旁白双气泡、自然退出与自动节拍。成人记忆按 `content_scope` 独立存储，普通聊天只保留非露骨关系桥接；语音只朗读角色对话，节拍同时等待展示间隔与当前语音完成，失败后仅本次互动降级文本。后台连续预生成使用可取消、可恢复的 staged beat：后台只缓存结构化文本，回到对应聊天后才逐拍提交、显示并生成语音；所有聊天共享用户可配置容量，用户输入会抢占并丢弃未展示拍。编写器新增依赖完整基础包校验的独立成人扩展页，并与基础包合并导入导出。
- **可核验的真实时长 soak**：`oclive bench --soak` 明确区分 8～120 秒的加速冒烟与显式 `--soak-real-time` 真墙钟模式，支持小数小时和可配置采样间隔；一次热身后再建立稳态 RSS 基线，聊天负载与采样时钟并行。schema v2 直接记录 Release 内核 PID 的 RSS/CPU、请求失败、提前退出、工作线程 join 与进程回收，失败时非零退出，避免把冷加载、Cargo 包装进程或名义 72h 冒烟误作泄漏证据。CLI 本机 HTTP 请求统一绕过系统代理，脚手架跨 Windows 盘符链接 `--kernel-source` 时保留正确绝对路径。

- **本地 HTTP API 认证**：桌面宿主启动 kernel 时自动生成并注入随机 `OCLIVE_API_TOKEN`；无头 `--api` 现在也默认要求显式设置同名变量，除公开探活 `GET /health` 外的路由须发送 `x-oclive-api-token`。仅隔离的本地开发可显式设置 `OCLIVE_API_ALLOW_UNAUTHENTICATED=1` 逃生；CORS 收窄至本机开发/Tauri 来源，OOCP 与进程重启烟测自动附加 token。

### Fixed

- **R18 本机设置撤销、扩展隔离与双层硬上限**：Chat Pro 成人设置新增“重置成年确认与 R18 设置”，会先取消在途分拍并恢复本机开关、角色选择、节拍和队列默认值，同时保留已有对话、记忆及取消失败时的可重试 tombstone。损坏的 `adult_extension.json` 现在只禁用该扩展，基础角色仍可普通加载，设置页显示醒目诊断。用户节拍输入限制为 500–60000ms、队列限制为 1–8；旧值与模型建议安全收敛，内核同时拒绝同一生成中的第 9 个未消费分拍。成人基座与 LoRA 继续各自独立确认，并补齐两条后端拒绝回归。
- **CI 供应链审计恢复为零漏洞**：升级 PostCSS / Nanoid、Undici 与 WebDriverIO 9.30.1，清除新披露的自定义 ID 零长度死循环、source map 任意文件读取及 HTTP 响应/缓存/头部处理漏洞；WebDriverIO 的浏览器管理依赖定向切换到 `@puppeteer/browsers` 3.2.0，以移除尚无修复版本的 `extract-zip` 符号链接路径穿越链，同时保留现有 `remote` API。生产与完整 npm audit 均恢复为 0。
- **近期情绪引擎与巨文件拆分巡检修复**：恢复 `ModelManagerBody` 拆分时遗漏的共享按钮与帮助组件导入，并用真实子组件挂载回归测试阻止 stub 掩盖模板解析错误；复杂情感后端现严格按角色有效槽位执行，省略或 `none` 不再读取、注入或写入叙事 hint，但主 LLM 的有效情绪标签仍会更新机器人六槽。remote / directory 降级输出的标签同样驱动当前情绪与事件；标记和插件 hint 统一按 Unicode 字符硬限 200，持久化层再次防御性截断；尾随未闭合 `[EMO]` 内容会完整剥离。英文情绪词表现支持标点、换行、制表符与 `no` / `not` / `never` / `n't` 否定，同时避免 `unhappy`、`glove` 等嵌词误判。
- **CosyVoice2 流式首块状态与分段诊断**：每次合成前恢复上游模型的初始 `token_hop_len`，避免前一轮流式增长到 50/100 后污染后续请求，造成流块减少并推高 TTFC；Sidecar、共享播放层和压力工具现贯通版本化分段计时、prompt cache 与客户端交付开销，72 小时硬件测试候选流程会原子刷新有界 checkpoint 并在中断后保留最后进度。现有 8 秒语音门禁与显存安全线均未放宽。
- **8GB 语音共存档位留足冷加载余量**：`gpu_balanced` 与共享 GPU 压力工具默认上限由 24 层调整为 22 层。RTX 5060 Laptop 8GB 实测中，24 层因系统波动使 CosyVoice 冷加载余量以 **2559MiB < 2560MiB** 被安全拒绝；22 层可完成 mixed-FP16 warm，并在五分钟 LLM/TTS 共存中保持峰值余量 **1370MiB**。`gpu_full` 与显式环境覆盖仍保留。
- **Loom Nightly 真模型恢复**：将会污染全部依赖的全局 `cfg(loom)` 改为桌面宿主包级 `loom-tests` feature；`oclive test --loom`、验证目录与 Nightly 现统一运行两个真实且有界的 Loom 交错模型，不再把未启用模型的占位 smoke 当作并发证据。面向独立生成项目的 `oclive ci init` 不再输出依赖主仓桌面路径的无效 Loom job。
- **npm 开发工具链供应链收口**：升级 ESLint 10 / Antfu 9.2 与 WebDriverIO 9.30，修复 `brace-expansion`、`fast-xml-parser` 命中和 Unicorn peer 契约冲突；移除捆绑 Vue 2/PostCSS 的 `vue3-sfc-loader`，改用仅在显式不安全 DEV 模式动态加载的官方 Vue SFC 编译器，并将目录插件脚本导入限制为 `vue`。完整与生产 npm audit 均成为硬门禁，仓库内全部官方/示例目录插件 SFC 进入编译回归测试。
- **CI 执行通道分流**：将 `loom`、`fuzz`、`cli-bench`、`visual-presentation-smoke` 与原生 `e2e-tauri` 从 PR/Push 主工作流迁至独立 `nightly-advisory.yml`，支持每日定时与按验证器手动触发。Nightly 失败在自身工作流真实变红但不阻塞 main，并为 CLI 性能与 fuzz/E2E 失败保留 artifact；主 CI 保留硬门禁，选择性执行由上方 Stage 3.1 的受信策略控制。
- **影子规划样本契约**：严格版本化的模拟语料现为 20 场景，并由 `ci:shadow-samples` 证据收集器覆盖文档、shared、角色包、目录插件、内核契约、脚手架、examples、Nightly 分层、CI 控制面、依赖锁、未知路径、Unicode/NUL 输入、混合域和 merge 策略。仓库契约测试锁定模块闭包、验证器、工作流坐标及 fail-safe 原因；生成证据明确标记“仅模拟、未执行验证器、不能证明零漏选”。
- **官方 CI 脚手架与审计诊断对齐**：`oclive ci init` 生成的工作流改用 Node 22，Cargo 审计默认失败即红，并修复 Loom step 名含未引号冒号导致的无效 YAML；`oclive lint --audit-ci` 现在按 YAML job/step 语义识别独立 `cargo audit` 或 Dimension 5 唯一所有权，只对审计所属 job/step 判断 `continue-on-error`，不会再被其他 soft job 误导。
- **成人分拍结构化输出与实机容量标定**：修复通用 Prompt 末尾“只输出角色台词”覆盖 Chat Pro 成人 JSON 契约的问题；成人请求现在以最终专用输出边界收尾，真实 Qwen2.5 7B GGUF 在缓存深度 1/2/4/8 下 15/15 拍完整结构化、零回退。新增 `scripts/measure-adult-stage.mjs` 复现脚本，并依据 RTX 5060 Laptop 8GB 与 CosyVoice2 共享显存测试把默认值保持为 2、建议范围标定为 2～4。
- **工程路径与启动诊断收敛**：修复 `oclive-cli init --kernel-source` 仍生成旧 `src-tauri` / 根 `crates` 路径的问题，并加入真实仓库布局断言；桌面、无头服务与生成工程共享同一 `--port` 解析，缺失、零值或非法端口均给出稳定诊断并以退出码 2 终止；应用数据目录初始化、共享内核备份/回滚与云模型 token 文件备份失败不再静默，共享内核提升也不再重复执行。
- **目录插件界面与语音侧车启动**：修复 Windows/WebView2 回传 `ocliveplugin://localhost/...` 时语音识别区和侧栏插件显示 `unknown uri`；整壳与全部 UI 插槽现在按平台生成协议地址——Linux/macOS/iOS 使用 `ocliveplugin://localhost/...`，Windows/Android 使用宿主映射的 `https://ocliveplugin.localhost/...`，避免非 Windows 发行版只挂载空 iframe。受限 iframe 统一在插件脚本执行前注入桥接并由父宿主注册 broker，修复语音识别 `OCLive bridge unavailable`；麦克风采集改由可信父宿主代理给官方语音工具栏，避免 opaque-origin iframe 报 `Invalid security origin`，且不放宽 `allow-same-origin`；采集启停采用串行状态机，授权途中取消不会遗留录音流。Voice v0.5 的转写提交带幂等 id，兼容旧插件的短窗重复事件，并恢复不受插件订阅白名单影响的宿主内部预热/流式朗读事件；流式 TTS 现在只按完整播放结束的音频扣除最终回复、首段不再切成三字碎片或等待额外 directive RPC，切换消息/角色会中止旧合成与已排程 PCM；正式 desktop profile 启用已通过基准的 Deep 前缀缓存。mumu 的安全回退卡片在 iframe 首次 load 时会补注册 broker，状态刷新保留旧内容并按角色/身份事件原位更新；插件 bootstrap、身份、轮询与卡片刷新均拒绝旧角色/旧代次结果回写。目录插件子进程启动即载入持久化 `config.json`，流式朗读只直连已确认可用的侧车，否则直接走 RPC；协议与配置失败写入带稳定标识的 `oclive_plugin` 日志。
- **回复复读与模型错误呈现**：标准回复后处理器会安全移除模型输出开头对本轮用户原句的完整复读（保留“你好”→“你好呀”等自然接话）；SSE/IPC 携带的结构化 `LLM_ERROR` 统一映射为可操作的本地化提示，不再直接向聊天界面显示原始 JSON。
- **纯蓝图角色包导入闭环**：Chat Pro 的 `.ocpak` / `.zip` / 已解压目录预览与安装现在原生识别 `pipeline.ocblueprint`，同层存在 legacy `manifest.json` 时以蓝图 `meta` 为准；运行时导出统一使用 `{role_id}/...` 顶层目录，修复编写器 v2 包无法经应用内入口导入的问题。
- **本机端点代理兼容**：Remote 插件、Remote Agent 与 OpenAI-compatible LLM 的 IPv4/IPv6 回环端点不再继承用户 HTTP 代理，避免 `localhost` 请求被错误转发后出现 502/超时；测试 mock 同步校验并回显 JSON-RPC request id。
- **活跃文档 truth 收敛**：产品执行与发版入口改链现行 SSOT；`check-stale-paths` 新增 G3/G12 守卫，禁止将 `handoff/archive/*` 产品清单重新写成现行依据。

### Removed

- **已完成使命的维护脚本**：移除已执行完毕的布局迁移、文件拆分、批量修复脚本，以及未形成受支持工作流的实验性本地 TTS 安装脚本；现行路径由 `check-stale-paths` / 文档链接门禁和正式 CLI 持续验证，历史仍可由 Git 恢复。
- **官方角色包调整**：移除 `shimeng`（诗梦）角色包；依赖官方磁盘角色的测试与示例改用仍发行的角色包或独立测试夹具。

---

## [0.5.0-preview.1] - 2026-07-10

**桌面宿主 `0.5.0`** · **角色包编写器 `0.5.0`** · 语音 side-channel v0.4 · Turn Thinking E/F · Fluent 默认壳 · Apache-2.0

### Breaking

- **许可证**：主程序由 AGPL-3.0 + 插件例外改为 **Apache-2.0**（根 `LICENSE` + `NOTICE`）。
- **Turn Thinking 默认**：`desktop.oclive.toml` 启用 `fast_persistence = "strong_only"`（Fast 闲聊不涨好感/不进长期记忆；强关系事件仍巩固）。
- **Affect 展示**：`RoleInfo` / `SendMessageResponse` 旧标量好感字段 deprecated；UI 改读 `display_metrics`。
- **语音**：Piper 移除产品路径（dev loop `--tts-sherpa` 保留）。

### Added

- **Roadmap wave 合并（2026-07-10）**：CI dimension5 增 Python 3.11（voice TTS ratchet）；loom 改 `RUSTFLAGS --cfg loom`（`cargo-loom` 已不可用）；`preferred_tts_profile` 角色切换联动（`voice.read_role_profile` + `useRoleVoiceProfileSync`）；`config.json` → `prompt_extra_sections` 生产接线（K-CONTRACT-WIRING-01）；文档 Wave-3（human-docs EN Done、dual-core 遗留 stub、ai-package EN、USER_MANUAL §3.6 语音）；e2e-tauri readiness 加固；Vitest 冒烟（Fluent 默认壳 · 流式开关）。

- **[docs] English mirror wave 2**：`README.en.md` 与中文首页结构对齐（四例子 · 三发行版 · 生态 · 路线图）；`creator-docs-en` 补齐 CREATOR_GOLDEN_PATH、role-pack 深读 8 篇、dual-core、PLUGIN_MARKET、RELEASE_VERSIONING、RFC summary；`human-docs-en` 补齐 modules 全槽/设施/侧通道 + paths 三路径；路径归一（`NAMING_CONVENTIONS`、`development/LIGHTWEIGHT_PROFILE`、合并 `APPLICATION_SCENARIOS`）；新增 **`scripts/check-doc-mirror.mjs`** 接入 `npm run check:rust` 与 dimension5。

- **语音首字发声优化**：流式朗读经 `streamingVoiceChunker` 过滤旁白/内心/动作行；首块更早出句；CosyVoice2 `/warm` 默认 **prime** dummy 合成；角色切换触发侧车预热与 directive 预取；插件 manifest `rpcTimeoutsMs` 声明长 RPC 超时；CSP `connect-src` 收窄至侧车默认端口 `50000`。
- **语音扩展 v0.4（情感 TTS · 可选）**：`com.oclive.voice.asr` 升至 v0.4 · 默认纯文字；`tts_expansion_enabled` 开启后 CosyVoice2 侧车 + 模型 DLC（`voice_model_pack.json`）+ `synth_provider`（bundled / local_http / cloud）；RPC 增 `voice.probe_tts` · `voice.warm` · `voice.list_model_packs`；`rules-v1` 产出 `emo_text` + 角色包 `ref_map`；流式首句 `voice:stream-sentence` 提前 TTS；**移除 Piper 产品路径**（dev loop `--tts-sherpa` 保留）。详见插件 [`README.md`](distros/chat-pro/plugins/com.oclive.voice.asr/README.md) · [`TRACK_VOICE`](human-docs/team/TRACK_VOICE_RECOGNITION.md)。
- **统一键位绑定系统（Phase 1–4）**：设置 → 常规 → 高级新增「键位绑定」（应用内 + 全局快捷键统一 UI）；全局插件快捷键继续复用 `save_hotkey_bindings` 注册系统级监听；`ShortcutHelp` 改为动态读取当前键位；语音插件新增 **V 按住说话**（`voice.holdToTalk`，窗口聚焦时生效，输入框聚焦不抢键）。
- **Chat Pro Windows 98 彩蛋皮肤**：Konami 解锁 → `data-skin=win98`（`oclive-runtime-skin`）；设置 → 常规开关；Fluent + Tool 正交叠加于 `data-theme` / `data-shell` / UI 缩放；合成 Win98 标题栏（`Win98TitleBar` + Tauri `setDecorations`）与对话框 3D 窗框；见 [`MODULE_MAP_AND_HANDOFF.md`](handoff/MODULE_MAP_AND_HANDOFF.md) §13.2。
- **独立通道 `voice.asr`（Windows 已交付 · v0.2–0.3）**：官方目录插件 [`distros/chat-pro/plugins/com.oclive.voice.asr/`](distros/chat-pro/plugins/com.oclive.voice.asr/) · `provides: voice.asr` · **不进**六槽 / `process_message`；`chat_toolbar` 按住说话 + `plugin_rpc_invoke`（`voice.probe` / `voice.transcribe` / `voice.import_model` / `voice.list_profiles` / `voice.speak` / **`voice.build_directive`**) → `com.oclive.voice.asr:submit` → `send_message` 或 `chat:set_input_draft`（`mode: fill`）；**v0.3** 增 TTS `tts_profile` · `auto_tts` · `rules-v1` 导演 · 角色包可选 `voice_profile.json`；sherpa-onnx 引擎 SSOT 在 [`examples/voice-loop-minimal/asr/`](examples/voice-loop-minimal/asr/) · [`tts/`](examples/voice-loop-minimal/tts/) 经 `rpc_server.mjs` spawn；实验 synth：`edge-tts` · `pilot-tts` · `cosyvoice` adapter；官方角色包 `ui.json` 默认启用工具栏/设置插槽；Win98 覆写见 `win98/component-plugin-toolbar.css` / `component-voice-settings.css`；`plugin_bridge` RPC 白名单单测；Linux/macOS profile 返回 `unsupported_platform`；注册表见 [`RFC_SIDE_CHANNEL_CAPABILITY_ENHANCEMENTS.md`](creator-docs/rfc/RFC_SIDE_CHANNEL_CAPABILITY_ENHANCEMENTS.md) §4.1。
- **Domain layering ports（#101 解阻塞）**：`LlmClient::supports_prefix_cache` / `generate_with_opts` / `generate_stream_with_opts`；`TurnThinkingStatePort`；`co_present` / `slot_runner` / `post` 去除 domain→infra 直连；`npm run check:rust` 前置 layering + CHANGELOG parity 守门。
- **Affect 展示通道 `display_metrics`**：`RoleData` / `RoleInfo` / `SendMessageResponse` 增 UI-only 指标（`favor` / `traits[7]` / `relation_summary`）；旧标量字段标 deprecated；前端 `roleStore` 优先读新字段。
- **CI 定向重跑降噪**：`.github/workflows/ci-rerun-flake.yml` 不再由每个 CI 完成事件自动创建工作流记录；维护者须手动指定失败 run ID，且仅当失败项为 `rust (<matrix-os>)` 加聚合 `ci-gate`、原 run 未重试过时才定向重跑一次。其他失败保留现场，不用重跑掩盖确定性问题。
- **Affect WS4.2–4.4（情感解耦）**：`apply_profile_evolution_atomic` 档案+七维同事务；深度档案 LLM 门控（强事件 OR 每 N 轮 OR 雷达 `radar_deep_pending`，默认 N=3）；`get_display_metrics` GET-only（Tauri + HTTP `/display_metrics`）；Tauri `affect:metricsChanged` 推送 + `roleStore` listen。
- **RFC affect 漂移闸**：`scripts/check-rfc-affect-drift.mjs` 接入 dimension5。
- **Wave E · Turn Thinking 持久化分流**：`[turn_thinking] fast_persistence = "strong_only"`（默认 `legacy`）；Fast 闲聊不写 long_term / favor / evolution；**Quarrel / Apology / Confession / Praise** 仍正常写入；RFC [`creator-docs/rfc/RFC_TURN_THINKING_PERSISTENCE.md`](creator-docs/rfc/RFC_TURN_THINKING_PERSISTENCE.md)。
- **Wave F · Turn Thinking 包级路由**：`config.json` → `turn_thinking`（OR/AND · Deep latch · ephemeral 局面摘要 TTL）；迁移 `035_turn_thinking_runtime.sql`；本句 rule event Router 前 prepass；RFC §8–12。
- **Chat Pro 流式取消**：新消息发出时 `AbortController` 打断上一轮 SSE；清理悬空 `streaming` 气泡。
- **Chat Pro 流式开关**：设置 → 常规 → 高级「流式回复」（`localStorage` `oclive.chat.streamEnabled`，默认开启）。
- **Wave D · Deep persona capsule**：`prompts/deep_capsule.txt`（≤2500 字）· `meta.deep_capsule_enabled` · Small+Deep 时 `PromptBuilder` 用 capsule 替代全量 Tier0；mumu 样例已启用。
- **Wave C · Chat Pro 流式**：主 UI 经 `sendMessageStream` 接 `POST /chat/stream`（SSE `event:token`）；失败自动回退 blocking `/chat`。
- **Chat Pro 正式 profile**：`desktop.oclive.toml` 启用 `[turn_thinking]` Auto/Fast/Deep（`event_impact_llm` 默认仍 true，仅 Deep 轮调 event LLM）。
- **`measure-ttft.mjs --profile desktop|desktop-latency`**：区分正式 profile 与开发 bench；[`handoff/TTFT_BENCHMARK.md`](handoff/TTFT_BENCHMARK.md) 双表 + OOCP S15 命令。
- **Monorepo 目录重组（kernel / distros）**：`kernel/` 收纳 Rust crates；`distros/{shared,chat-pro,theater,desktop-tauri}` 拆分桌面发行版；RFC 见 [`handoff/distros/ARCHITECTURE_DECOUPLING_RFC.md`](handoff/distros/ARCHITECTURE_DECOUPLING_RFC.md)。
- **Theater Track A 工程卫生（轮次 16）**：[`handoff/theater/MODE2_UNFREEZE.md`](handoff/theater/MODE2_UNFREEZE.md) 模式 2 解冻 checklist；`theater-prompt-drift` 接入 `dimension5-acceptance.mjs` 与 `test:theater:smoke`；minimal 导演插件示例自包含 `prompts/`；`data/plugins.json` 登记 `com.oclive.theater_director_official`。
- **AI 剧场 Patch 涟漪升级**：poke 默认 `mode=patch`（局部 prose 小剧情 + 保留 skeleton 尾部）；`patch_variant` 双候选后台生成 + `TheaterVariantBackdrop` 拖拽切换；设置 → 舞台 Tab 可选 ripple 降级与自定义 poke 主角。
- **`CODE_OF_CONDUCT.md`**（Contributor Covenant）。
- **`human-docs-en/`** 最小集（L0–L3 + 08/09/10 英文摘要）。
- **`human-docs/08_PR_GATE_MATRIX.md`**、**`03_GLOSSARY.md`**、**`10_SETUP_WINDOWS.md`**。
- **`handoff/GOOD_FIRST_ISSUES.md`** 策展表。
- **`npm run check:ci-local`**；`package.json` `engines.node >=22`、**`.nvmrc`**。
- 前端：`distros/shared/src/api/plugin/*`、`useMainShell*`、`useChatStorageSettings`、`chatStoreSend`。

### Changed

- **Node 运行时基线 20 → 22**：当前 ESLint/Vue i18n 工具链已要求 Node 22；`.nvmrc` 成为 GitHub Actions `setup-node` 的单一版本来源，仓库契约测试阻止 workflow、`package.json` 与开发文档再次漂移。
- **Voice ASR v0.2.1（识别质量）**：聊天栏录音 WebM/Opus 经 `audioCapture.ts` 解码并重采样为 **16 kHz mono WAV** 再送 sherpa（修复此前误当 PCM 导致的识别极差）；麦克风约束启用 echoCancellation / noiseSuppression / autoGainControl；最短录音 350ms；引擎侧识别器缓存、过静音门控（`audio_too_quiet`）、可选 **ffmpeg** 压缩音频回退；新增 **medium** ASR profile 占位（设置里切换，需自行导入模型）。

- **Win98 皮肤 CSS 分层重构**：单体 `theme-win98.css` 拆为 `distros/shared/src/styles/win98/`（L0 tokens · L1 primitives · L2 壳 · L3 面板/组件 co-locate unscoped import）；最大化满框无青绿边、主窗 2px 圆角、对话框 navy 标题条贴边；见 [`MODULE_MAP_AND_HANDOFF.md`](handoff/MODULE_MAP_AND_HANDOFF.md) §13.2 样式依赖表。
- **Win98 皮肤抛光**：补全 `modal-backdrop` / `TimeDial.backdrop` 遮罩；Tool `UiSidePanel` navy 标题条与 Win98 ✕；合成标题栏改用 OCLive 应用图标（`public/oclive-icon.png`）。
- **Fluent「更多」面板 IA**：动作按钮顺序改为 设置 → 模型 → 插件 → 市场 → 快捷键说明；磁贴按 核心 / 插件 / 场景 / 开发 分组，Debug 移至末尾；设置 → 常规移除无内容的「快捷键」占位小节（说明入口保留在「更多」与 Ctrl 长按）。面板磁贴改为自适应栅格（`auto-fill minmax`），按占地大小从左到右排列（设置 / 场景跨两列，其余单列），日常聊 / 剧情两种模式下均整齐对齐。
- **Chat Pro 默认壳 Fluent**：`resolveOcliveShell()` fallback 由 `tool` 改为 **`fluent`**（安静客厅）；`VITE_OCLIVE_SHELL=tool` 仍可显式启用 ToolShell；早启动 `index.html` `data-shell` 同步；暗色品牌黛绿与浅色同色相（`--fluent-accent`）；角色 `primaryColor` 轻度染色（focus / 用户气泡 / runtime rail）；FluentShell 挂载 `InteractionModeBar` 为壳内唯一模式切换；互动模式 IA 见 [`MODULE_MAP_AND_HANDOFF.md`](handoff/MODULE_MAP_AND_HANDOFF.md) §13.1。
- **Prompt 力学彻底文本化（RFC #2 深化）**：`PromptBuilder` 不再向对话 prompt 注入任何好感/关系数值、关系阶段、事件块、边界语气指引或七维数值派生口吻（删除 `build_event_relation_state` / `build_boundary_tone_guideline` / `build_current_state` 及其数值辅助函数）；人设与语气完全由核心档案 + `mutable_personality` 叙事 + 用户情绪线索驱动，仅保留无数值的「真实性约束」防编造守门；七维/好感退场为 `display_metrics` 只读展示。
- **Chat Pro 默认 profile**：`desktop.oclive.toml` 启用 `fast_persistence = "strong_only"`（Fast 闲聊不涨好感/不进长期记忆；强关系事件仍巩固）。旧 session 数据不回滚。
- **仓库物理布局**：根 `crates/`、`src-tauri/`、`src/` 分别迁至 `kernel/crates/`、`distros/desktop-tauri/`、`distros/{shared,chat-pro,theater}/`；根 `npm run tauri:dev` / `tauri:dev:theater` 行为不变。
- **Theater 文档 SSOT 扫尾**：`theater_director` 由「拟/Deferred」统一为**已交付（2026-06）**（DISTRO_DEFAULT_PLUGINS · ARCHITECTURE · NAMING · ROADMAP §7 · IA）；[`TECHNICAL_DEBT_INVENTORY.md`](handoff/TECHNICAL_DEBT_INVENTORY.md) 轮次 16；验收链指向 [`PLAYTEST_MATRIX.md`](handoff/theater/PLAYTEST_MATRIX.md)。
- **hybrid 聊天镜像**：`rebuild_mirror_best_effort` / `delete_mirror_best_effort`（K-ROBUST-01）。
- **`canonical_llm_sync` / `plugin_state` / MCP·Ollama 降级**：`tracing::warn!`（K-ROBUST-02/03）。
- **内核快照与存储能力探测 degraded UI**（`kernel.ts`、`useKernelStatus`、`ChatStorageSettingsPanel`）。
- **`process_message` 可读性收尾**：`preflight_turn` / `PostLlmCtx` / `PreLlmOutput` 分组；`events.rs` / `blueprint_v2_slot_registry.rs` 模块提取；`SettingsView` Tab 子组件；`role_runtime` 子模块；`blueprint_v2` 测试外移。
- **handoff 目录整理**：`THEATER_*` → `handoff/theater/`、`VSCODE_*` → `handoff/vscode/`；新增 `handoff/launcher/`、`handoff/pack-editor/`、`handoff/studio/` 发行版附带文档入口；修复 theater greenfield 后断链。
- **README / CONTRIBUTING / SECURITY** 社区基建更新；PR 模板链到 PR 门矩阵；可选 `scripts/setup-dev.ps1`。
- **`chat_storage` pack 校验**：`oclive pack validate` 现校验 `config.json` → `chat_storage`（backend / location / 正整数 / replay 阈值 0.1–1.0），与 `reply_post_processor` 同级；`CHANGELOG.en.md` parity 同步。
- **五维审查收口（Batch 1–3）**：架构总览共景主链与 Stable 代码对齐；VS Code / 跨宿主文档改为 policy-first；`user_identities` 校验语义与 `load_role` 一致；`reply_post_processor` 在 `enabled` + `directory` 时校验非空 `plugin_id`；`ProcessMessageError` stage 保留于对外 `AppError` message；聊天回合 `role_runtime` 预取合并、`memory decay` 单条 CASE UPDATE、`SessionCache` 跳过重复 interaction_mode seed；workspace `default-members` 排除 `fuzz`；`chatStore` 加载与 `addMessage` 小优化。
- **Prompt guardrails 升格与页脚去重**：`KERNEL_DIALOGUE_GUARDRAILS` 恒含「状态延续」「倾诉优先」「篇幅随输入」，包级 `reply_quality_anchor` 无法换走；删除独立 `【回复结构】` 段；语气区块去除 `warmup_level` / `影响因子` 等系统术语；官方 mumu/shimeng/枫侵月锚点瘦身为仅人设差异。
- **许可证变更**：主程序由 AGPL-3.0 + 插件例外改为 **Apache-2.0**（根 `LICENSE` + `NOTICE`）；支持闭源商业发行版与嵌入式下游自由组合内核；`LICENSE_POLICY.md` 已同步。
- **官方发行版 · 日常聊 / 剧情模式分界**：`distro.oclive.toml` 新增 `[interaction]`；新增 `desktop-chat` profile；`desktop` / `vscode` 默认 `pure_chat`；首启 seed 优先级为发行版 → 角色包 → `pure_chat`。
- **纯聊 UI 瘦身与设置分层**：日常聊隐藏场景/时间/插件侧栏与精确好感分；设置分「常用 / 更多选项」；聊满 N 轮提示开启剧情模式。
- **用户身份惊喜解锁**：首屏不展示身份选择；聊满 5 轮或关键词触发「原来你还可以是…」身份 sheet。
- **互动模式默认与归一**：首启固定日常聊；用户切换后写入 `role_runtime` 下次沿用；模式切换归一至输入框上方 `InteractionModeBar`；顶栏「更多」移除语言/外观/插件重复入口。
- **日常聊隐藏插件**：纯聊模式下隐藏插件槽、市场、快捷键 Ctrl+Shift+F 与设置「插件」分栏；剧情模式恢复完整插件能力。
- **产品叙事对齐**：README / AGENTS / 定位文档统一为「AI 角色组装平台」；冻结项（dual_core、blueprint v3、expert_routing）表述为「机制已预埋，默认关闭」；聊天存储明确 hybrid 为生产路径。
- **Profile 调度 UX**：桌面状态栏与设置 → 内核与连接、VS Code 状态栏统一 profile 适配文案（attach / mismatch / pin / replace / degraded）。
- **发行版 Profile 解析 SSOT**：`distro.oclive.toml` 统一经 `oclive_kernel_runtime::distro_oclive_file` 解析（K-PROFILE-01）。
- **Host domain 再导出**：runtime 引擎模块 re-export 标记 deprecated；`check-host-reexport-imports.mjs` ratchet（D-OPUS-05）。
- **`resolve_*` 命名裁决（D-NAME-01）**：35 处非策略函数改为 `load_*` / `find_*` / `pick_*` / `build_*` / `merge_*` / `compute_*` / `invoke_*`；22 个跨宿主/回合策略锚点保留；动词表见 `NAMING_CONVENTIONS.md` §4.4。

### Added

- **Theater Release 打包链**：`npm run tauri:build:theater` · `OCLIVE_TAURI_SHELL=theater` · roles 子集（`theater-breakfast-a/b`）经 [`scripts/filter-theater-roles.mjs`](scripts/filter-theater-roles.mjs) 写入 `src-tauri/resources/roles/`。
- **Theater 15s 工程代理**：[`scripts/theater-stranger-proxy.mjs`](scripts/theater-stranger-proxy.mjs) · 聚合于 `npm run test:theater:smoke`（CI `frontend` job）。
- **Theater 思路与路线 SSOT**：[`handoff/theater/DEVELOPMENT_ROADMAP.md`](handoff/theater/DEVELOPMENT_ROADMAP.md)（模式 1 greenfield；旧 `THEATER_*` 文档已移除）。
- **三发行版内核 smoke（Pro / Flash）**：`npm run test:distro:smoke` 聚合 profile mirror · distro kernel e2e · Tauri bundled-first；`e2e-distro-kernel` 新增 **theater** scenario；CI **`cross-host-e2e`** 追加 `e2e-tauri-bundled-kernel` 与 VS Code profile diff。结项见 [`handoff/THREE_DISTRO_KERNEL_CLOSURE.md`](handoff/THREE_DISTRO_KERNEL_CLOSURE.md)。
- **Chat Pro bundled-first spawn（K-SCHED-05/01）**：Tauri `bundle-kernel-for-tauri.mjs` · `pick_best_for_spawn` bundled → shared → dev；`binary_upgrade` replace 默认关。
- **VS Code Flash profile 镜像**：`examples/distro-profiles/vscode.oclive.toml` ↔ 姊妹仓 `distro.oclive.toml` · `npm run test:distro-profile-mirror`。
- **契约扩展信封（V-CONTRACT Phase 0）**：`SlotExtension { schema_id, data }`；`EmotionResult` / `ComplexEmotionOutput` 可选 `extension`；`PromptInput.extra_sections` 在锚点前注入通用段落；演化规则见 `EXTENSION_POINTS.md`。
- **热路径 stage tracing（K-PERF-02）**：`oclive_turn` target 输出 per-`ChatStage` `elapsed_ms`；采样见 `creator-docs/getting-started/PERFORMANCE.md` §6。
- **CHANGELOG CI 门（K-DOC-02）**：`scripts/check-changelog-parity.mjs` 接入 `dimension5-acceptance.mjs`。
- **AI 剧场 v0（theater 发行版）**：`examples/distro-profiles/theater.oclive.toml`；`TheaterShell` 首屏（隐藏六槽/蓝图）；早饭场景 + 双反差角色包 + 预生成 `skeleton.json`；3 戳点芯片 + 本地 Ollama 局部 beat 改写（失败降级）。
- **产品冻结声明**：内核停扩直至 Theater v0 陌生人验证 — 见 [`handoff/theater/DEVELOPMENT_ROADMAP.md`](handoff/theater/DEVELOPMENT_ROADMAP.md) §4.8。
- **创作者黄金路径**：`creator-docs/getting-started/CREATOR_GOLDEN_PATH.md`（与内核文档分离）。

### Performance

- **记忆衰减写盘批处理（K-PERF-01/06）**：`DbManager::persist_memory_decay_batch` 由「每条记忆一次独立 `UPDATE`」改为「单事务批量提交」；rank 后每回合仅调用一次（衰减写回 + `accessed_at` 触达合并）。见 `long_term_memory.rs` 与 `turn_pipeline/pre.rs`。
- **前端外壳懒加载（K-PERF-09）**：`App.vue` 改用 `defineAsyncComponent` 动态导入 `FluentShell` / `ToolShell`，仅按 `resolveOcliveShell()` 结果加载当前外壳，未渲染的外壳不再进入首屏主 chunk。
- **热路径 DB 合并（K-PERF-03~06）**：每回合一次 `EffectiveSessionConfig`；`get_role_runtime_snapshot` 单查；`TurnPrefetch` 共享 / `agent=none` 跳过 agent DB；记忆 decay 单事务。基线见 [历史记录：OPUS_48_PERF_BASELINE.md](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/archive/OPUS_48_PERF_BASELINE.md)。
- **长驻内存/SQLite（K-PERF-07/08/12）**：`SessionCache` 六 map cap+TTL；`personality_vector` 复合索引 migration `033`；`hybrid_store` 去掉多余 `get_chat_session`；`role_cache` LRU(32)；LLM startup probe 后台化。
- **前端壳内懒加载与轮询退避（K-PERF-10/11）**：`FluentShell`/`ToolShell` 非首屏面板 `defineAsyncComponent`；`useKernelStatus` 在 tab hidden 时 60s 退避。
- **RoleRuntimeSnapshot 下游复用（K-PERF-20）**：`relation_snapshot` / `post` / `pre` Profile 路径共享快照；每回合 `get_current_emotion` ≤1（写后刷新除外）。
- **Ollama 模型 settings 批量读（K-PERF-21）**：`resolve_effective_ollama_model` 经单次 `get_app_settings([provider, remote_model])` 批量读取。
- **聊天 session 列表与 upsert（K-PERF-22）**：session 列表 snippet 窗口函数 JOIN；`upsert_chat_session` `RETURNING` 消除写后重读。
- **长期记忆与操作日志索引（K-PERF-23）**：migration `034_perf_indexes.sql`（`idx_ltm_role_content` / `idx_operation_logs_role`）。
- **post 阶段 Role clone 减少（K-PERF-24）**：`TurnContext.role_arc` 供 profile evolution spawn 复用。
- **`pre_llm` Wave 1 并行（K-PERF-14）**：`turn_pipeline/pre.rs` 以 `tokio::try_join!` 并行 context / emotion / 模型 / narrative hint / 记忆五路只读；`oclive_turn` 输出 `pre_llm_wave1` 汇总；采样见 `PERFORMANCE.md` §6。

### Fixed

- **历史聊天记录在剧情场景下消失**：冷启动统一 `bootstrapChatForRole`（await 拉取 + `beginNewChatSessionOnRestart` 折叠）；移除 `interactionMode` watch 的 `immediate` 竞态；`loadedBucketKeys` 防止空占位桶短路；切角色时按后端有会话的场景 / 角色包场景 / IDB 索引回退加载。守门 `chatStoreScene.test.ts`、`chatStoreLoad.test.ts`，见 [`CHAT_STORAGE_ARCHITECTURE.md`](handoff/CHAT_STORAGE_ARCHITECTURE.md)。
- **Ctrl+Shift+S 打开设置失效**：`useGlobalHotkeys` 误引用未传入的 `opts.openSettingsView`（运行时为 `undefined`），改为调用本地 `openSettingsView`；theater 壳仍发 `theater:settings`。
- **语音插件 `get_plugin_settings_ui` 桥接失败**：`ui_slots` 经 `plugin_bridge_invoke` 调用插件设置读/写时，桌面未在 `dispatch_local_bridge_command` 分发 `get_plugin_settings_ui` / `set_plugin_settings_config`，报 `unsupported bridge command`；已路由至 `plugin_config.rs`。

---

## [0.4.0] - 2026-06-12

### Added

- **立绘 catalog（A2/B1）**：`portrait_catalog.json` SSOT；7 固定槽 + 高级多条目；`visual_state_id` / `performance_directive` additive DTO。
- **表现导演**：`pick_portrait_with_catalog` + 复杂情感 `narrative_hint` 闭环；legacy `portrait_emotion` 七 tag 零回归。
- **视觉表现 v1**：`materialize_directive`（image/live2d/rig3d/procedural）；distro `[visual_presentation].mode` gating（`off` / `image_only` / `stage_full`）。
- **OOCP S16**：固定的关闭/开启 fixture 分别断言视觉字段省略，以及 `visual_state_id` + `performance_directive` 输出，避免官方角色配置演进使协议测试失真。
- **编写器**：`PortraitCatalogEditor`、分级导出 profile（`desktop-full` / `vscode-lite` / `theater`）、`visual_presentation` UI。
- **VS Code Flash**：HTTP 解析 `visual_state_id` / `performance_directive`；catalog 路径优先于 tag 文件名。
- **Theater**：`TheaterStagePanel` + `Live2DStageAdapter` 接线（Cubism defer，PNG fallback）。

### Changed

- RFC 立绘/视觉表现状态更新为 Phase 1–4 delivered。
- `theater.oclive.toml` bundled profile 同步 `stage_full`。

---

## [0.3.0] - 2026-06-07

**桌面宿主 `0.3.0`** · **VS Code 扩展 `0.3.0`** · **`SendMessageResponse.schema` 14**

### Breaking

- **`SendMessageResponse.schema`** 升至 **14**：可选字段 `raw_reply`（仅当请求 `include_raw_reply: true` 且 post-processor 改变文本时返回）。
- **`high_risk_grants.json`**：仅接受规范权限键（`mcp:http`、`mcp:stdio`、`process:spawn`、`network:*`）。旧版 `mcp_http` / `directory_plugin_process_spawn` 等别名不再读取；请手动迁移文件后重授。

### Changed

- **实验性双核运行时**：`oclivenewnew-tauri` 新增 Cargo feature **`dual_core`**（默认关闭）。启用后编译 `dual_pipeline*` 并在 `role.dual_core_gated()` 时走实验核路径；`cargo build -p oclivenewnew-tauri --features dual_core`。
- **双核状态口径**：运行时双核文档状态更新为 **Opt-in Beta（默认关闭）**；对外交付仍以 Stable 路径为默认。

### Added

- **User Identity & Reply Post-Processor Phase 2（收尾）**：HostProfile `[user_identity]` / `[post_process]` 合并；remote/directory 后处理后端；HTTP `/user_identity/*`；桌面与 VS Code 身份切换；`RoleInfo` / `GET /role_info` 后处理只读字段；调试面板后处理状态行。见 [历史 Phase 2 记录](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/archive/USER_IDENTITY_REPLY_POST_PROCESSOR_PHASE2.md)。
- **文档**：ROLE_PACK_SPEC §1.1 / §9.7、架构总览「正交能力单元」、USER_MANUAL §3.4–3.5、RFC Phase 2 验收勾选。
- **遗忘曲线与关系演化（`config.json`）**：艾宾浩斯长期记忆衰减（`memory.decay_halflife_days`）；重复提及强化（`mention_count` + `reinforcement_factor`）；沉浸模式下亲密值疏远与关系阶段降级（`relation.*`）；虚拟时间流速（`time.speed`）与首次沉浸对齐 `life_schedule` 起点；强化记忆微幅推动七维人格 / 可变档案「记忆塑造」。规范见 [ROLE_PACK_SPEC §9](creator-docs/role-pack/ROLE_PACK_SPEC.md)。
- **双核质量验收补强**：OOCP 新增可选 **S14**（experimental 合法 DAG 成功路径）；`oocp-test-suite` CI job 现以 `--features dual_core` 构建并执行 `run.mjs --include-dual-core`（覆盖 S13 降级 + S14 成功路径）；新增 `src-tauri/tests/dual_core_happy_path.rs` 集成测验证 `DualPipelineRunner::run_experimental` 成功路径。

#### Chat Storage（phase 3）

- **插件化后端**：支持 `hybrid`（默认，SQLite + JSON 镜像）、`file`（纯 JSON）、`sqlite`（纯数据库）三种 `ConversationStore` 实现；选择方式：环境变量 `OCLIVE_CHAT_STORAGE_BACKEND` 或角色包 `config.json` → `chat_storage.backend`；`oclive-cli init` 交互步骤已加入后端选择。
- **记忆回放**：`replay_memory_extraction` / `get_replay_progress` — 从聊天记录合并重提取 AI 记忆（去重按关键词相似度，可配 `replay_similarity_threshold`，默认 0.6）；设置 → 存储管理支持角色 / 场景 / 会话三级回放与进度轮询。
- **File 后端功能补齐**：`search_messages`（按 `chats/{role_id}/` 遍历 JSON）；`replay_memory_extraction`（聊天读文件、记忆写入 SQLite `long_term_memory`）；`list_sessions_by_role` 供 role 范围回放。
- **能力探测与 UI**：`get_chat_storage_capabilities` 返回 `supports_search` / `supports_replay` / `supports_cleanup` / `backend_kind`；存储管理面板按后端动态显示搜索、清理、回放入口，并展示当前后端友好名称（i18n）。
- **可配置项**：`config.json` 新增 `chat_storage.backend`、`chat_storage.replay_similarity_threshold`（可选，向后兼容）。
- **开发者**：`ConversationStore` trait 扩展 `list_sessions_by_role`、`supports_*`；`replay.rs` 的 role 范围收集改走 trait 而非直接查 DB。架构见 [handoff/CHAT_STORAGE_ARCHITECTURE.md](handoff/CHAT_STORAGE_ARCHITECTURE.md)。

---

## [0.2.0] - 2026-05-22

**桌面宿主 `0.2.0`** · **`oclive-cli` `0.1.0`** · **`oclive_kernel_runtime` `0.2.0`**（独立 SemVer，见 [RELEASE_VERSIONING.md](creator-docs/development/RELEASE_VERSIONING.md)）。

### Breaking

- **角色包 v2**：新包以 **`pipeline.ocblueprint`**（`schema_version: 2`）为唯一配置中枢；`oclive pack validate` **默认 v2**。旧包迁移：[V1_TO_V2_MIGRATION.md](creator-docs/role-pack/V1_TO_V2_MIGRATION.md)。
- **CLI**：移除顶层 `publish`、`plugin search/update`、`registry login`（见 [DEPRECATED_COMMANDS.md](./kernel/crates/oclive-cli/DEPRECATED_COMMANDS.md)）。

### Added

- **蓝图 v2 与架构图**：`slot_registry` / 会话 `set_session_slot_override`、写盘 **`save_role_slot_registry`**；黄金包 **`roles/mumu`** 等已迁 v2。
- **双核（Dual-core）**：`runtime_config.dual_core` + `pipeline.experimental` 实验步，失败静默降级稳定核 `co_present`（默认关）。
- **`oclive-cli` 工具链**（22 个顶层子命令）：`init`（含 **`--monolith`**）、`build`、`bench`（`--matrix` / `--cold-start` / `--soak` / `--save`）、`dev`、`pack`、`doctor`、`test --oocp`、`explain` 等；见 [OCLIVE_CLI_GUIDE.md](creator-docs/cli/OCLIVE_CLI_GUIDE.md)。
- **Monolith 焊接模式**：`init --monolith` → `build` → 双二进制 **`bench`**；[RFC_OCLIVE_MONOLITH_MODE.md](creator-docs/rfc/RFC_OCLIVE_MONOLITH_MODE.md)。
- **HTTP `--api`**：`GET /health`、`POST /chat`；CI **OOCP 黑盒 S0–S11** + 进程重启烟测。
- **Agent / MCP**、目录插件高风险授权、插件 HTML **`OclivePluginBridge`**、市场索引安装。
- **启动自检** `startup_health`；**`oclive explain`** 全量 `AppError` 词条；**`oclive doctor`** 蓝图三项检查。
- **编排**：`TurnContext` 收敛回合参数；`AppStateBuilder` + 策略注册表拆分；滚动文件日志（`OCLIVE_LOG_DIR` / `--api`）。

#### 聊天记录跟随角色包

- **`config.json` → `chat_storage.location`**：新增 `"role_pack"` / `"global"`（默认 `"global"`，向后兼容）。`"role_pack"` 时聊天记录存在角色包目录下的 `chats/` 子目录，角色包目录不可写时自动回退到全局路径并打印 warn 日志。
- **init 脚手架**：`oclive-cli init` 新增「聊天记录存储位置」交互步骤（跟随角色包 / 全局位置）。
- **存储管理面板**：选中角色后显示当前存储位置标签（📁 跟随角色包 / 🗄️ 全局位置）。
- **导出格式变更**：`export_role_chats` 格式由 ZIP+base64 改为组合 JSON（`application/json`）；内容不变，移除 `zip` 依赖。

### Changed

- **主编排**：Tauri 与 HTTP 均经 **`process_message`**；入口蓝图 **不再**作首轮 DSL 调度。
- **角色包格式**：`pack validate` 默认 v2（`--profile legacy` 保留旧包）；manifest/settings 顶层键白名单收紧。
- **Tauri**：`generate_handler!` 按域分组注释；移除 `reqwest` `blocking` 与 `@tauri-apps/api/fs` 直连（改自定义 command）；插件 bridge 脚本外置为前端 IIFE 资源。
- **架构图 v2**：移除手拖连线 composable（边由 `slot_registry` 派生）。
- **前端**：i18n 域拆分、`tauri-api` 模块化、Vite vendor chunk 拆分；`App.vue` 顶栏面板抽取。

### Fixed

- **错误处理**：统一 **`AppError` / `KernelErrorBody` JSON** + 前端 **`apiErrors`** 映射（含 invoke 与 HTTP 同形）。
- **SQLite**：WAL + 连接池（`sqlite_pool.rs`）；Release profile 调优（`opt-level=3`、`codegen-units=1`）。
- **并发**：内存 **`Cache`** 读锁优先 + 容量上限；角色冷加载 **`DashMap` inflight**（不再依赖 `Arc::strong_count`）。
- 插件事件订阅竞态、自定义事件被 `bridge.events` 误拦、Remote 未配置 URL 时的可见警告等。

### Performance

- Release 二进制采样约 **12 MiB PE / 7.6 MiB .text**（见 [PERFORMANCE.md](creator-docs/getting-started/PERFORMANCE.md)）。
- 目录插件 IPC in-flight 合并（catalog / bootstrap / plugin_state）；`pluginStore` 刷新与 slot memo 优化。

### Engineering

- 工作区 **`cargo clippy -D warnings`** 与 CI 对齐；共享 **`oclive_validation`**；**`invoke` 热路径**集成测 11 条。
- **`npm run check:release`** 发版闸门；Playwright **`vite preview`** 首屏（Ubuntu CI）。

### Documentation

- [COMPATIBILITY.md](creator-docs/COMPATIBILITY.md)、[PRODUCT_RELEASE_CHECKLIST.md](https://github.com/linkaiheng2233-cyber/oclivenewnew/blob/925310c83c94d53dda66fda8eb0c0f1cd9f50de4/handoff/archive/PRODUCT_RELEASE_CHECKLIST.md)、双语 **creator-docs-en** 镜像与蓝图 v2 文档收口。

---

## [0.2.0] — 2026-04-02

（0.2.x 周期内较早合入项；已包含在上列 **0.2.0** 发版说明中。）

### Added

- 大角色包导入进度：后端 `import_progress` 事件 + 前端导入进度条模态框。
- 角色包导入前预览（`manifest.json` peek）与冲突处理：当角色 ID 已存在时弹出“覆盖/取消”确认。
- 角色包导入支持 **`.zip`**（与 `.ocpak` 相同容器）以及 **已解压目录**（与 `roles/{角色id}/` 布局一致）；见 `roles/README_MANIFEST.md`。
- 场景切换欢迎语：`switch_scene` 成功后读取 `scene.json` 的 `welcome_message`（或稳定随机 monologue）并自动插入聊天区人设消息。
- 关系阶段升级提示：`send_message` 响应增加 `relation_state`，前端在“升级”时插入系统消息。

### Changed

- 虚拟滚动策略：`ChatMessageList` 在有消息时始终启用虚拟滚动（减少 DOM 压力）。
- 角色包导出命名：导出文件默认改为 `{role_name}_{version}.ocpak`（安全化文件名）。

### API

- `send_message` 响应新增 `relation_state`；`emotion` 仍表示用户输入侧七维分析。

---

## [0.1.0]

- 初始公开基线（以仓库内首次标记版本为准）。
