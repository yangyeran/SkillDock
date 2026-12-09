# SkillDock

SkillDock 是在自己电脑上运行的用户级 Skill 管理界面。它把 Claude、Codex、Gemini、WorkBuddy 的用户目录和额外指定的来源放进同一份目录，支持搜索、拖拽分组、平台入口管理和中文描述。分组、平台开关、上下文计划各有独立的作用范围。

## 克隆后，让 AI 帮你安装和使用

在克隆的 SkillDock 目录里打开能运行本机命令的 AI 编程助手，复制下面这段。分组和 WorkBuddy 接入是可选步骤。

~~~text
请在当前仓库帮我启动 SkillDock，并带我验证它在这台电脑上能用。

1. 先读 README.md 和 package.json，检查操作系统和 node --version。按项目的 Windows x64 快速开始操作。缺少 Node.js 24 时，请说明需要安装什么并等我确认。核心应用无需 npm install。
2. 启动本地服务，把终端实际打印的地址给我。检查 /api/overview，告诉我实时扫描发现了多少个用户级 Skill。如果有条目，选一个展示名称和来源，让我能在「全部 Skill」里找到它。如果没有，问我 Skill 存在哪个目录。保留现有分组和平台开关。
3. 可选：根据实际扫描到的用户级 Skill 的 SKILL.md，按功能创建分组并归类。先读名称、描述，归类不明确时再读正文。读取仓库现有的分组操作方式后执行，保留我已有的分组和归属。完成后列出分组与成员，刷新页面核对持久化。
4. 可选：问我是否要试用 WorkBuddy 会话接入。若要，让我先选要共享的 Skill，同名时用来源路径区分。按 README 的「WorkBuddy 会话接入试用」导出所选 ID，只为 skilldock 配置本机 stdio 连接器，保留其他连接器，并提示我在哪里确认信任。
5. 接入后在 WorkBuddy 新任务中调用 list_shared_skills，再用返回的精确 ID 调用 read_shared_skill。用本次导出目录的 calls.jsonl 核对这两次调用。若你无法操作 WorkBuddy，请把我能直接发送的验收提示词给我，等我发送后再核对记录。
~~~

### 当前接入范围

| 功能 | 平台 |
| --- | --- |
| 扫描用户级 Skill、管理平台目录入口 | Claude、Codex、Gemini、WorkBuddy |
| 发现和同步已配置的 MCP 服务 | WorkBuddy、CodeBuddy、Gemini、Claude、Codex |
| 按索引查询、再按 ID 读取 Skill 正文的会话试用 | WorkBuddy |

WorkBuddy 是会话接入的示例。前两行是 Skill 目录管理和 MCP 配置管理的支持范围；其他平台的会话按需读取尚未接入。平台目录入口由各宿主发现，MCP 配置存在也需要在宿主内核对连接状态。

## Windows 快速开始

1. 安装 64 位 Node.js 24。在 PowerShell 运行 `node --version` 确认版本。核心应用使用 Node 自带的 SQLite，解压后即可启动。
2. 把发布 ZIP 解压到当前用户可写的目录。双击 `start.cmd`，也可以进入目录运行 `node server.js`。
3. 用浏览器打开终端打印的本机地址。默认从 `http://127.0.0.1:4173` 开始，占用时尝试后续端口。关闭终端或按 Ctrl+C 即可停止。
4. 在「总览」确认数据来源是「实时扫描」，核对扫描入口和时间。切到「全部 Skill」，搜索一个已安装条目，在详情核对实际路径。页面显示「演示」或「快照」时，数据来自对应的离线视图。

### 怎么确认生效

| 操作 | 实际影响 | 验证方法 |
| --- | --- | --- |
| 在分组页新建组，再把卡片拖到「全部 Skill」上方的分组标签 | 修改 SkillDock 数据库中的归属；目标标签在拖入时放大 | 点击目标组，检查成员；刷新页面再检查一次。触屏或键盘用户可用详情里的分组选择框 |
| 在详情开启某个平台 | 在该平台的用户 Skill 目录建立指向源目录的链接 | 检查目标目录的链接，重新扫描。再按宿主自己的刷新方式或新开会话，核对宿主列出的条目 |
| 点击「加入计划」 | 把条目加到当前页面的上下文预算估算，刷新会清空选择 | 切到「上下文计划」查看条目和估算大小。同一 Skill 的平台开关独立于此计划 |
| 点击「翻译描述」 | 切换目录和详情里的描述，保留可搜索的原始名称与磁盘文件 | 搜索 `diagram-design` 等英文名称，查看描述旁的「离线词释」或「中文译文」。点击关闭可查看原文 |
| 查看「Skill 使用」 | 从 WorkBuddy 本地 trace 统计已记录的 Skill 调用 | 核对调用次数、最近使用时间。其他平台的请求总数无法证明哪一个 Skill 被调用 |

**会话接入状态**　SkillDock 提供页面计划。平台开启表示宿主有目录入口；宿主决定何时发现、选择和读取内容。SkillDock 目前无法替宿主裁剪上下文、保证命中某项 Skill，或向已打开的会话注入内容。界面中的 KB 是摘要和正文的体积估算，实际 token 消耗由宿主和模型决定。

## 扫描范围和设置

实时扫描查找下列根目录的直接子目录及其链接，读取其中的 `SKILL.md`。指向同一实体的入口去重，点号或下划线开头的条目会跳过。系统 Skill、应用安装目录和插件缓存不在默认根目录内。另有安装位置时，把包含各个 Skill 子目录的上一级目录加入额外根。

| 环境变量 | 默认值或用途 |
| --- | --- |
| `SKILLHUB_USER_SKILLS` | 首选用户入口 `~/.workbuddy/skills` |
| `SKILLHUB_SHARED_SKILLS` | 共享来源 `~/.cc-switch/skills` |
| `SKILLHUB_EXTRA_ROOTS` | 默认 `~/.agents/skills`。多个路径用分号隔开，设置后替换默认额外根 |
| `SKILLHUB_CC_DB` | 默认只读打开 `~/.cc-switch/cc-switch.db`，用于补充来源等信息。没有该库也可管理本地 Skill |
| `SKILLHUB_DB` | 默认 `data/hub.db`。保存分组、翻译配置、缓存和操作历史 |
| `SKILLHUB_PORT` | 指定服务起始端口 |
| `SKILLHUB_TOKEN` | 为本机页面和 API 设置口令。浏览器用户名为 `skilldock`，密码填环境变量值；API 客户端可传 `X-SkillHub-Token` |

四个平台的默认用户入口分别为 `~/.claude/skills`、`~/.codex/skills`、`~/.gemini/skills` 和 `~/.workbuddy/skills`。以下 PowerShell 示例将自定义目录加入扫描，同时保留默认额外根。

```powershell
$env:SKILLHUB_EXTRA_ROOTS = "$env:USERPROFILE\.agents\skills;D:\MySkills"
node server.js
```

## 翻译、MCP 和更新

- **离线词释** 使用内置词典，保留未命中术语。需要整句译文时，Windows x64 用户可先运行 `setup-translator.cmd`，它下载固定版本的 llama.cpp 和腾讯混元 GGUF 模型并校验 SHA-256。模型约 1.13 GB。运行 `start-translator.cmd`，在「翻译设置」点击「检测本地服务」和「使用本地模型」，然后开启「翻译描述」。运行时和模型单独安装。[运行时发布页](https://github.com/ggml-org/llama.cpp/releases/tag/b12977) · [模型版本](https://huggingface.co/tencent/HY-MT1.5-1.8B-GGUF/tree/265b2e615a7dc9b06c435dc878829ad99a512ba2)
- **远程翻译** 可配置兼容 OpenAI 的 HTTPS 端点。开启后会把待翻译描述发送给该端点。API 密钥存于本机 SQLite，数据库没有应用层加密。不要分享数据目录。
- **MCP 服务器** 页展示 WorkBuddy、CodeBuddy、Gemini、Claude、Codex 的已识别配置。选来源和目标，核对待处理项，点击「应用更改」才写入。涉及 Codex TOML 时需要 PATH 上可执行的 Python 3.11+；跨格式同步支持 stdio 的 `command`、`args`、`env`。配置包含凭据时，同步也会把这些字段复制到目标宿主。修改已有配置前的备份位于数据库旁的 `mcp-backups/`。界面反映配置是否存在，连接状态请到对应宿主核对。
- **上游更新** 适用于有 GitHub 来源的条目。首次检查没有本地提交记录时建立追踪基线。详情支持更新预演；预演要求明确指定上游路径，整仓为单个 Skill 时用 `.`。预演展示目标提交和目录。当前页面提供检查和预演。后台正式更新将先备份到数据库旁的 `backups/`，同源链接共享更新后的文件。
- **使用报告** 在数据库旁的 `reports/` 按日期追加 WorkBuddy 汇总。报告包含 Skill 名称和次数，不含用户问题文本。备份和报告均应留在本机。

### WorkBuddy 会话接入试用

此试用让 WorkBuddy 通过本地 stdio MCP 查询明确共享的 Skill，再用精确来源 ID 读取一份 `SKILL.md` 快照。网页「上下文计划」和 WorkBuddy 的原生 Skill 列表仍各自独立。

1. 从 SkillDock 的 `/api/overview` 找到要共享的条目，核对其 `fullPath`，复制 `id` 字段。
2. 在 SkillDock 目录运行 `node tools/share-workbuddy-skill.js <来源ID>`。可传入多个 ID。命令会打印本次导出的 `manifest.json` 绝对路径。
3. 在 WorkBuddy 的「自定义连接器」添加 `skilldock`。配置类型为 `stdio`，`command` 填 Node.js 可执行文件的绝对路径。`args` 填两个独立参数，第一个是仓库内 `tools/workbuddy-mcp.js` 的绝对路径，第二个是上一步打印的清单绝对路径。保存后在 `skilldock` 条目确认信任。
4. 新开一个任务，先要求调用 `list_shared_skills` 并查看返回的摘要，再要求调用 `read_shared_skill` 读取其中一个 ID。导出目录的 `calls.jsonl` 记录实际成功调用的工具、时间和读取的 ID。

导出时冻结摘要和正文，更新原文件后要重新导出并指向新清单。只共享你愿意提供给 WorkBuddy 所选模型的内容。停用时可在 WorkBuddy 的连接器管理中关闭 `skilldock`。

## 优点和已知限制

| 优点 | 使用时需要知道 |
| --- | --- |
| 一个目录检索多个平台和共享源；分组不会移动原文件 | 默认扫描已配置的用户根，磁盘其他位置需手动添加。缺少仓库元数据的条目归入本地类，来源标签不能证明作者身份 |
| 同一实体只列一次，同名副本按真实路径分别显示和分组 | 平台已有另一份同名 Skill 时会阻止新增入口。独立目录和有多个入口的来源需在宿主目录处理。同名副本暂时保留上游更新限制 |
| 可离线完成检索、分组和词释，本地模型可提供整句翻译 | 词典只能覆盖部分词汇。本地模型需要额外磁盘、内存和推理时间。模型返回的译文仍需人工核对 |
| 能核对文件位置、分组持久化、平台入口和已有调用记录 | 平台可见性、调用证据、页面计划是三件事。其他宿主的 Skill 级调用、自动任务路由和会话级按需加载尚未接入 |
| Node 应用无需安装第三方 npm 依赖 | 本版以 Windows x64 验收。Node、可选的 Python 和模型独立安装，macOS 与 Linux 未做发布验收 |

## 测试与升级

运行 `npm test` 可复现随包的隔离回归测试。完整测试需要 Node 24 和 Python 3.11+。测试在临时目录生成示例 Skill、宿主配置和数据库；更新器用固定响应测试中断、备份和替换。真实宿主采用哪个 Skill，仍需在该宿主的新会话中确认。

升级前先停止服务，备份整个 `data/` 目录。保留已有数据目录，或在新版本启动前用 `SKILLHUB_DB` 指回原数据库；使用本地模型时也可复用校验通过的模型与运行时下载包。

按来源分组的版本以真实目录作为条目标识。旧分组在名称只对应一个来源时自动迁移。同名且无法区分来源的旧记录会保留在数据库，具体副本可在页面重新归类。移到另一个真实目录的 Skill 会以新条目显示。
