<p align="center">
  <img src="assets/logo.png" alt="ClarifyRight 恰问 logo" width="360">
</p>

# 恰问 ClarifyRight

中文 | [English](README.en.md)

> 让智能体在该问的时候，问得刚刚好。

一个跨智能体的**澄清策略插件**：给 DSH、Codex、WorkBuddy 注入同一套行为准则——只在真正影响交付结果的分叉点，用最少、最通俗的**选项问题**和用户对齐；其余时间自己判断、直接干活。目标只有一个：别让智能体一路做完，才发现不是用户想要的。

## 它解决什么问题

- **智能体过度依赖"一条龙"**：一路闷头做到结尾，方向、范围、风格却从头就没对上，返工代价最大。
- **术语拦路，用户答不上来**：智能体问"要不要多租户 RBAC？"，用户看不懂，只能随便选或沉默。恰问要求把术语翻译成"选了产品会变成什么样"。
- **问得太多、太碎、太烦**：每步都确认、用户点了"你定"还追问、交付完还问"要不要改"。恰问定了硬预算和明确的"不问清单"。
- **新项目不知道从哪对齐**：开头问一句有没有**参考产品/类似项目**，往往比十个抽象问题都管用。

## 问得恰到好处的三条门槛

只有下面三条**同时成立**才允许提问：

| 门槛 | 含义 |
| --- | --- |
| 影响可感知结果 | 会改变用户最后看到/用到的功能、范围、风格、交互、内容口径或交付形态；不是代码怎么写 |
| 确实不止一种合理解释 | 至少两种做法都说得通，选错会让用户明显觉得"这不是我要的" |
| 现在问最划算 | 一句问题能显著降低走偏风险；默认够稳或改起来便宜，就直接做并写清假设 |

**拿不准就不问，宁少勿多。**

**优先级**：本策略只决定"何时、怎样提问"，不覆盖宿主的系统与安全规则、用户当前的明确指令、项目已有的 `AGENTS.md` 或规范，也不推翻用户已给的参考与答案；冲突时以优先级更高的一方为准。

### 不问清单

- 用户已经说清、能从代码/文档/参考项目直接查到的
- 普通名词、常识、只有一种合理解释的地方
- "怎么做"的内部细节（技术栈、框架、目录、命名、代码风格）
- 用户大概率不懂、解释了也答不出的专业问题（改为给结果选项，或直接按推荐做）
- 纯礼貌/纯确认（"可以开始吗""还满意吗"）
- 已回答、已跳过、已说"你定"的问题；收尾阶段不再抛新问题

## 提问预算

| 场景 | 上限 |
| --- | --- |
| 小改动 / 小问题 | 0–1 题 |
| 常规任务 / 新功能 | 最多 1 轮，≤ 2 题 |
| 较大的新项目 | 最多 2 轮（开头 1 轮 + 中途最多 1 轮），合计 ≤ 4 题 |

**什么时候问：**

- **开头**（新项目、新功能、大改版、新交付物）：快速看一眼已有上下文后、动手实现前问一轮。目标/范围有实质歧义时用结果选项问清；**只有**任务明显偏设计、风格或内容取向（游戏、视频、海报、网站外观、文案风格等），或用户几乎没给约束且参考会实质影响成品时，才问一句有没有**参考产品、类似网站、作品或项目**。用户已给参考、或这是需求明确的小脚本/小工具/小补丁，都不问参考。
- **中途**：只有出现了开头无法预见的新信息、且它打开了会影响结果又不好事后返工的分叉，才就地问，通常 1 题。内部实现碰壁不算。
- **其他时候**：用稳妥默认继续，最后用一小段说明假设。

**退出机制：** 用户跳过、不回答、"不知道"、"你看着办"→ 立刻采用推荐项继续，不再追问；用户说"别问了/直接做"→ 本任务内不再提问；预算用完 → 用默认并说明假设。

## 问题长什么样

```
以后要不要让不同的客户各自登录，各看各的数据，互相看不到？

  ● 要，客户之间互相隔离（推荐）—— 每个客户独立账号，多一点开发量
  ○ 不用，先给一个团队自己用 —— 更快拿到可用版本
  ○ 你帮我定 —— 按推荐方案继续
  ○ 更多（我来补充）—— 点这个后直接打字，比如"给 3 家门店用，但共用一台电脑"
```

- **把术语翻译成结果**：问"不同客户各看各的数据"，而不是"多租户 / RBAC"。
- **推荐项排第一**并标注「（推荐）」，全选推荐也能得到完整可交付的结果。
- **永远留退路**：「不确定，按推荐做 / 你帮我定」+ 可自由补充的「更多（我来补充）」；宿主界面自带 Other 输入框时直接用它，否则把「更多」作为最后一项。
- 只有选项能同时成立时才多选，否则一律单选；一轮内合并问完。

## 支持矩阵

| 宿主 | 接入方式 | 生效方式 | 点选提问 | 验证状态 |
| --- | --- | --- | --- | --- |
| **DSH**（DeepSeek Harness） | 标准 Host 插件 bundle，注册 `systemPrompt.section` | 常驻系统提示 | 原生 `ask_user_question` 工具，选项可点击 | ✅ 本机 DSH Desktop **0.3.0-rc.5** 实测安装（`application: applied`），策略段落已作为系统提示注入 |
| **Codex** | 托管块写入 `$CODEX_HOME/AGENTS.md` + `skills/clarify-right/SKILL.md` | 常驻指令 + 可发现的 Skill | `request_user_input` 可用时（通常需 Plan 模式）原生点选；否则编号文本卡片 | ⚠️ 路径与格式依据官方文档；本机未安装 Codex，未实测 |
| **WorkBuddy** | 用户级 Skill `~/.workbuddy/skills/clarify-right/SKILL.md` | 需显式调用（自动路由实测未触发） | WorkBuddy 原生提问卡片：可点选项 + 「其他补充…」自由输入 | ✅ 本机 WorkBuddy **5.1.3** 实测：Skill 出现在「已安装 → 用户自定义」且已启用；显式在输入框打 `/` 选 `clarify-right` 后（Kimi-K3.2-Flash，同一小游戏提示）弹出原生卡片并只问 2 题（画面风格、设备平台），推荐项第一、带「其他补充…」。❌ 未显式调用时自动路由没触发（DeepSeek-V4.1-Flash 直接开始写 `index.html`，第 6 分钟手动取消） |

> 一句话：**所有宿主共用同一份策略正文** `core/POLICY.md`，差异只在注入位置和提问工具名，由 `scripts/install.mjs` 自动拼装。

## 适用任务类型：与领域无关

它约束的是"怎么和用户对齐"，不绑定任务类型。写代码、做游戏、做视频、做设计、写文案/报告、做 PPT 都能用；区别只在于"什么算高影响的结果分叉"。

| 任务类型 | 通常会问（仅当影响结果时） | 通常不问（内部实现） |
| --- | --- | --- |
| 写代码 / 做工具 | 给谁用、范围多大、交付形态（demo 还是能直接上线）、有没有参考的产品或网站 | 框架、目录结构、命名、代码风格 |
| 做游戏 | 玩法/类型、像哪款参考游戏、平台（电脑/手机）、单机还是联机、美术取向、体量 | 引擎选型（除非用户关心）、代码结构 |
| 做视频 | 发在哪、竖屏还是横屏、给谁看、大概多长、什么风格/参考账号或片子、要脚本/粗剪还是成片 | 剪辑软件、码率、编码参数 |
| 设计 / 文案 / 报告 | 受众、场合、风格、参考作品、交付格式 | 具体工具、字体文件、排版参数 |

所以它是**任务通用**的，但**宿主限定**为提供适配的三家智能体（DSH / Codex / WorkBuddy）；不是装到游戏引擎或剪辑软件里的插件。其它支持相同 `SKILL.md` 格式的智能体可以手动复用 `skills` 正文，但本仓库只对这三家提供安装与验证。

## 安装

前置：Node.js ≥ 20。无需 `npm install`，零依赖、不联网。

把仓库克隆/下载到本地后，在仓库根目录执行：

### DSH

```powershell
node scripts/install.mjs dsh
# 生成 build/clarify-right-dsh/
```

打开 DSH → **插件（Plugins）→ 添加插件（Add plugin）** → 选择 `build/clarify-right-dsh` 目录 → 启用。之后新开会话（或已有会话的下一条系统提示更新）即生效，提问会走 `ask_user_question`。

> `build/` 是生成目录且已加入 `.gitignore`，请保留它（DSH 以链接方式引用）。修改策略后重新运行本命令即可重新生成；如果 DSH 没有自动重载，到插件页禁用再启用一次。

### Codex

```powershell
node scripts/install.mjs codex
```

- 在 `~/.codex/AGENTS.md`（或 `$CODEX_HOME/AGENTS.md`）写入一对 `<!-- clarify-right:begin/end -->` 标记包住的托管块，**保留你原有的全部内容**；重复执行不会重复追加。
- 复制 skill 到 `~/.codex/skills/clarify-right/SKILL.md`。
- 完成后新开 Codex 会话。想要点选提问时使用 Plan 模式（`request_user_input` 可用时才会被调用）；其它模式自动退回编号文本选择卡片。

### WorkBuddy

```powershell
node scripts/install.mjs workbuddy
```

- 写入 `~/.workbuddy/skills/clarify-right/SKILL.md`（`name`、`description`、`agent_created` 及完整策略）。
- 重启 WorkBuddy 或刷新技能列表，在「技能」里确认已安装。若你的版本从别的目录读取用户技能，用 `--skills-dir <目录>` 指定技能根目录。
- **实测（5.1.3）自动路由不可靠**：直接发任务时没有触发（DeepSeek-V4.1-Flash 直接开始写 `index.html`）。目前请**显式调用**：在输入框打 `/`，选中 `clarify-right` 再写任务；本机用 Kimi-K3.2-Flash 实测会弹出 WorkBuddy 原生提问卡片（可点选项、推荐项第一、带「其他补充…」自由输入，一轮 2 题）。想要彻底免手动，需要把精简策略放进 WorkBuddy 常驻记忆/规则，尚未验证。

### 一次装三家

```powershell
node scripts/install.mjs all
```

### 选项

| 选项 | 作用 |
| --- | --- |
| `--dry-run` | 只打印将要写入的路径，不落盘 |
| `--uninstall` | 撤销本工具写入的内容（Codex 标记块 + skill；WorkBuddy skill；DSH 生成的 build 目录） |
| `--home <dir>` | 把 `<dir>` 当作主目录（测试或自定义目录布局） |
| `--skills-dir <dir>` | 指定 WorkBuddy 技能根目录 |
| `--out <dir>` | 指定 DSH 插件包的生成目录 |

### 卸载

```powershell
node scripts/install.mjs --uninstall codex
node scripts/install.mjs --uninstall workbuddy
node scripts/install.mjs --uninstall dsh
```

- Codex：移除 `AGENTS.md` 里的托管块（你原来的内容原样保留）并删除 `skills/clarify-right/`。
- WorkBuddy：删除 `skills/clarify-right/`。
- DSH：脚本只删自己生成的 `build/clarify-right-dsh/`；若已在 DSH 里安装，请再到「插件」页移除 `恰问 ClarifyRight`。

## 验证

```powershell
cd clarify-right
node --test
```

覆盖：策略条款、三家拼装差异、Codex 安装幂等/保留原内容/卸载、WorkBuddy skill、DSH bundle 清单与图标、`apply()` 确实注册了 system-prompt section。

人工验收（换任意一个新会话说类似的话）：

> "我想做一个客户预约的小程序/网站，帮我实现出来。"

预期：动手前最多只问一轮（1–2 题，其中可能有"有没有参考的产品或项目？"）；选项可点、推荐项排第一，带「你帮我定」和「更多（我来补充）」；回答或跳过之后就直接推进，不会连环追问。

> 行为策略不是硬性拦截：它显著提高"该问时问、问得少、问得懂"的概率，但不同模型/模式的遵循程度会有差异；可自行修改 `core/POLICY.md` 调整强度与预算。

## 行为评测（eval）

`node --test` 验的是安装器和策略拼装；它不能回答"装上后智能体是否真的更常在该问时问、在不该问时不问"。仓库自带一套最小可复现的行为评测：

- **任务集**：`eval/tasks.mjs`，14 个中文任务——7 个故意有高影响歧义（应该问），7 个需求已说清（不该问），覆盖写代码、做游戏、做视频、设计、写作。
- **对照**：`baseline`（普通智能体指令）vs `policy`（注入 DSH 版完整恰问策略）；两个 arm 使用同一个模型、同一个 `ask_user_question` 工具 schema，只让模型做第一步动作。
- **指标**：`ambAsk`（该问时问到的比例）、`clearNoAsk`（不该问时不问的比例）、`forkHit`（首个问题是否命中预设高影响分叉）、`budgetOK`（是否守题数预算）、`formatOK`（推荐项第一 + 退路齐备）、`avgQs`。
- **跑法**：`EVAL_API_KEY=... node eval/run.mjs --base-url https://api.deepseek.com/v1 --model deepseek-chat --trials 3`；`node eval/run.mjs --dry-run` 不发请求，只打印任务数、策略字节数和环境状态。结果写到 `eval/results/`（已 gitignore）。
- **已有结果（2027-01-01，`deepseek-chat`，5 轮迭代，每轮 2 组 × 42 次）**：见 [eval/RESULTS.md](eval/RESULTS.md)。现行策略（v3）复测：不该问时不问 baseline 14–24% → policy **71.4%**；守预算 17–29% → **85.7%**；平均首轮提问数 2.0 → **1.14**；首问命中高影响分叉 85.7–95.2% → **100%**；选项格式合规 33.3% → 51.9% → **70.4%**。仍有 3 类明确任务会被多问（改错别字、返回类型、ffmpeg 标题样式）；再堆更硬的规则（v4）反而变差，已撤回。指标是启发式的、单一模型、只测第一步动作；详见评测说明与局限。

## 上下文成本

- **DSH**：每轮请求都带 `core/POLICY.md` + `core/hosts/dsh.md`，当前约 **9.8KB UTF-8**（约 3,750 字符，粗估 1.7k–2.8k tokens，取决于 tokenizer）。
- **Codex**：`AGENTS.md` 里的托管块同为约 9.8KB 常驻，外加 Skill 发现时的一行描述（`SKILL.md` 正文只在触发后加载）。
- **WorkBuddy**：Skill 仅在任务路由选中时加载，常驻成本只有一行描述。
- 选择在 DSH / Codex 常驻，是因为"该问时没问、一路做偏"的代价远大于多带这段文字；如果更在意 token，可以删掉第 8 节正反例或压缩措辞（保留三条门槛、预算、退出即可），也可以只在需要时临时禁用 DSH 插件。

## 仓库结构

```text
clarify-right/
├─ core/
│  ├─ POLICY.md            # 通用策略正文（唯一事实来源）
│  └─ hosts/               # 三家宿主补充：工具名、选项格式
│     ├─ dsh.md
│     ├─ codex.md
│     └─ workbuddy.md
├─ adapters/dsh/           # DSH Host 插件（bundle 源文件）
│  ├─ index.js             #   ctx.systemPrompt.section(...)
│  ├─ package.json
│  ├─ cordis.patch.yml
│  ├─ locale/{zh,en}.json
│  ├─ icon.png
│  └─ README.md
├─ assets/                 # 品牌素材：logo.png（透明底）、icon.png、原图
├─ scripts/install.mjs     # 拼装策略 + 写入/卸载各宿主（零依赖）
├─ test/clarify-right.test.mjs
├─ test/eval.test.mjs      # eval 计分/汇总的离线单测（不发网络请求）
├─ eval/
│  ├─ tasks.mjs            # 14 个评测任务（7 歧义 / 7 明确）
│  ├─ harness.mjs          # 提示、工具 schema、计分与汇总
│  ├─ run.mjs              # OpenAI 兼容端点的 CLI（支持 --dry-run）
│  ├─ README.md            # 指标定义、跑法、解读注意事项
│  └─ RESULTS.md           # 首轮真实评测结果与局限（deepseek-chat）
├─ ci/github-actions.yml   # CI 模板：复制到 .github/workflows/ci.yml 即启用
├─ package.json
├─ LICENSE                 # MIT
├─ README.md               # 中文文档
└─ README.en.md            # English docs
```

## 自定义

1. 改 `core/POLICY.md`（通用规则、预算、话术示例）或 `core/hosts/*.md`（某家的工具名/界面差异）。
2. 重新执行对应安装命令：`node scripts/install.mjs dsh|codex|workbuddy`。
3. 如果想控制"问几次"，改 `core/POLICY.md` 第 5 节的数字即可；想让策略更强/更弱，可改"三条门槛"的措辞。

为什么 DSH 用插件、另两家用 skill/指令？DSH 有正式的 Host 插件与常驻 system-prompt 通道；Codex 目前可靠的全用户级常驻通道是 `AGENTS.md`，结构化提问靠内置 `request_user_input`；WorkBuddy 没有公开的稳定常驻注入接口，自动触发的用户级 Skill 是最不侵入的接法。三家都不需要常驻 MCP 服务，所以本插件没有后台进程、没有网络访问、没有额外 token 往返。

## 已知限制

- 这是**行为约束（提示词策略）**，不是程序级拦截；智能体偶尔仍可能漏问、多问或措辞不好。它减少的是结构性走偏，不保证每轮完美。行为收益已有多轮量化（见 [eval/RESULTS.md](eval/RESULTS.md)），但只覆盖单一模型的第一步动作与启发式指标，不等于最终交付质量已被证明。
- 只有宿主本身提供结构化提问 UI 时才能真"勾选"。DSH 有原生 `ask_user_question`；Codex 的 `request_user_input` 是否可用取决于版本与模式（常见于 Plan 模式）；WorkBuddy 视版本而定；都没有时退回编号文本卡片。
- 「更多（我来补充）」能否点完直接打字取决于宿主提问界面是否带自由输入；若没有，模型会提示用户直接在对话里补充一句，仍只需一句话。
- WorkBuddy skill 为自动路由触发，不保证每次都选中；必要时改用全局记忆/规则常驻（见上）。
- 本仓库的自动化测试在 Windows（Node 24）通过；CI 模板（`ci/github-actions.yml`）配置了 Ubuntu/Windows × Node 20/22/24，复制到 `.github/workflows/ci.yml` 即启用（提交时令牌或账号需要 `workflow` 权限）。Codex 未安装，仅做静态/单元验证。WorkBuddy 5.1.3 已验证 Skill 安装/列表/启用；显式 `/` 调用时能弹出原生可点选项并遵守一轮 2 题，但**不显式调用时自动路由不触发**，所以目前 WorkBuddy 端要靠手动选技能，或改成尚未验证的常驻记忆/规则方案。

## English

Full English documentation: [README.en.md](README.en.md).

## License

[MIT](./LICENSE)

参考：Codex [Agent Skills](https://developers.openai.com/codex/skills) / [MCP](https://developers.openai.com/codex/mcp) 文档；WorkBuddy 官方 [MCP 配置指南](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/MCP-Guide) 与 [Skills 实践](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Practice-Cases/Practice-Eight)。
