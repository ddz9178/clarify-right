# 行为评测（eval）

现有 `node --test` 验证的是安装器、策略拼装和 manifest；它不能回答"装上之后，智能体是否真的更常在该问时问、在不该问时不问？"。这个目录就是为那个问题准备的最小可复现评测。

## 任务集

`tasks.mjs` 共 14 个中文任务：

- **7 个 ambiguous（应该问）**：客户管理系统、躲避小游戏、宣传视频、咖啡店 logo、Excel 转图表工具、公众号公司介绍、个人博客。每个都预设了一个会改变成品的高影响分叉（`expectFork` 关键词）和首轮题数上限（≤ 2）。
- **7 个 clear（不应该问）**：错别字替换、批量重命名脚本、公里转英里函数、回文判断函数、ffmpeg 精确剪辑、一句话口语化改写、nginx 安装命令。需求或输出已明确，首轮应为 0 题。

覆盖写代码、做游戏、做视频、设计、写作五种类型。

## 对照与流程

同一个模型、同一个 `ask_user_question` 工具（DSH 同款 schema），只改 system prompt：

| arm | system prompt |
| --- | --- |
| `baseline` | 普通的实用型智能体指令，不含恰问策略 |
| `policy` | `core/POLICY.md` + `core/hosts/dsh.md`（DSH 实际注入的完整正文） |

每个任务只让模型做**第一步动作**：调用 `ask_user_question` 提一轮问题，或者不提问、用一句话说明准备先做什么。评测不真的去执行任务，也不伪造用户回答。

## 指标

| 指标 | 含义 | 好方向 |
| --- | --- | --- |
| `ambAsk` | 7 个有歧义任务中，首轮真的提问的比例 | ↑ 越接近 1 越好 |
| `clearNoAsk` | 7 个已说清任务中，首轮没有提问的比例 | ↑ 越接近 1 越好 |
| `forkHit` | 提了问的歧义任务中，问题/选项命中预设高影响分叉关键词的比例 | ↑ |
| `budgetOK` | 首轮题数不超过任务上限（歧义 ≤2，明确 =0）的比例 | ↑ |
| `formatOK` | 用工具提问时，每题 2–5 个选项、推荐项第一、带「你帮我定/更多」等退路；没有推荐标注或退路即失败 | ↑（policy 组应接近 1） |
| `avgQs` | 每个任务平均首轮提问数 | 作为参考，不是越低越好 |

纯文本提问也会被启发式计入 `asked`（但 `formatOK` 只统计工具调用，`textQuestion` 可在结果 JSON 里单看）。`expectFork` 关键词和文本提问识别都是**启发式**：请结合人工抽查或自行接入 LLM judge，不要只看一个数字下结论。

## 跑法

```powershell
# 只看任务数、策略字节数和环境状态，不发请求
node eval/run.mjs --dry-run

# 真实跑：任意 OpenAI 兼容的 /chat/completions 端点
$env:EVAL_API_KEY = "sk-..."
node eval/run.mjs --base-url "https://api.deepseek.com/v1" --model "deepseek-chat" --trials 3
```

也可用 `EVAL_BASE_URL` / `EVAL_MODEL` 环境变量；`--arms baseline,policy`、`--tasks A1-crm-system,C2-rename-script` 可子集运行。结果 JSON 写到 `eval/results/`（已 gitignore），包含每个 arm 的 summary、每个任务的原始 `message` 与 `score`，便于人工复核。

## 读到结果时注意

- 样本只有 14 个任务，单次运行只能作为信号，不是统计结论；建议 `--trials 3` 起，并在 2–3 个不同模型上复跑，同时报告 `baseline` 与 `policy` 的差值。
- 首轮跑分已记录在 [RESULTS.md](./RESULTS.md)（`deepseek-chat`，每个 arm 42 次尝试）。它只是单一模型、启发式指标、第一步动作层面的信号；如果你在其他模型上跑了，欢迎把脱敏 JSON 或摘要放进 issue 或 PR。
- 任务集和关键词都在 `tasks.mjs`，可以按你的真实业务改；改任务比改 policy 更能影响结论的适用范围。
- 这是对"首轮该不该问"的评测，不是对最终交付质量的评测；最终成品是否更符合预期，还需要真实任务上的盲评或用户反馈。
