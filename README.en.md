<p align="center">
  <img src="assets/logo.png" alt="ClarifyRight logo" width="360">
</p>

# ClarifyRight

[中文](README.md) | English

> Ask at the right moment — and only as much as needed.

A cross-agent **clarification policy plugin**: it injects one shared set of behavior rules into DSH, Codex and WorkBuddy. The agent aligns with you through a handful of plain-language **multiple-choice questions** only at decision forks that can change the delivered result; the rest of the time it decides sensibly and gets to work. The single goal: don't let an agent run all the way to the end before realizing it built the wrong thing.

## What it solves

- **One-shot overdrive**: the agent works head-down to the finish line while the direction, scope or style never matched what you expected — the most expensive kind of rework.
- **Jargon barriers**: the agent asks "Do you need multi-tenant RBAC?", you can't tell what that means, so you guess or stay silent. ClarifyRight turns jargon into "what the product will look like if you choose this".
- **Too many, too small, too annoying questions**: confirming every step, nagging after you picked "you decide", asking "anything else to change?" after delivery. ClarifyRight sets hard budgets and an explicit *do-not-ask* list.
- **No idea where to start aligning a new project**: one question about a **reference product / similar project** at kickoff often beats ten abstract questions.

## Three gates — all must hold before asking

| Gate | Meaning |
| --- | --- |
| Changes what the user perceives | It changes the features, scope, style, interaction, content or deliverable form the user ends up seeing or using — not how the code is written |
| More than one reasonable interpretation | At least two approaches make sense in context, and picking the wrong one makes the user say "that's not what I wanted" |
| Asking now pays off most | One question clearly lowers the risk of going off track; if the safe default is good enough or cheap to change later, just do it and state your assumptions |

**When in doubt, don't ask. Less is more.**

**Priority:** this policy only decides *when and how to ask*. It does not override the host's system and safety rules, the user's explicit current instructions, existing project `AGENTS.md` files or conventions, or references and answers the user already gave; if they conflict, the higher-priority source wins.

### Do-not-ask list

- Anything the user already specified, or that can be read directly from code, docs or the reference project
- Ordinary nouns, common sense, and anything with only one reasonable interpretation
- Internal "how" details: tech stack, frameworks, directory layout, naming, code style
- Questions that are too technical for the user to answer even after an explanation (offer outcome-based options, or just follow the recommended default)
- Pure politeness or confirmation ("may I start?", "are you happy with it?")
- Anything already answered, skipped or handed over with "you decide"; never raise new questions at the wrap-up stage

## Question budget

| Situation | Cap |
| --- | --- |
| Small change / small question | 0–1 questions |
| Normal task / new feature | At most 1 round, ≤ 2 questions |
| Larger new project | At most 2 rounds (1 at kickoff + at most 1 midway), ≤ 4 questions in total |

**When to ask:**

- **Kickoff** (new project, new feature, major redesign, new deliverable): after a quick look at existing context and before implementing, ask one round. If goal/scope has substantive ambiguity, settle it with outcome-based options; **only** when the task is clearly design/style/content-oriented (games, videos, posters, site look, copy style…) or the user gave almost no constraints and a reference would materially shape the result, ask whether there is a **reference product, similar site, work or project**. Skip the reference question if the user already gave one, or for small scripts/tools/patches with clear requirements.
- **Midway**: only when new information appears that could not have been foreseen at kickoff, opens a fork that changes what the user gets, and is expensive to fix after delivery. Ask right there, usually a single question. Internal implementation obstacles don't count.
- **Otherwise**: proceed with a safe default and summarize your assumptions at the end.

**Exit rules:** user skips, doesn't answer, says "don't know" or "you decide" → take the recommended option and continue, never re-ask; user says "stop asking / just do it" → no questions for the rest of the task; budget exhausted → use defaults and state assumptions.

## What a question looks like

```
Should different customers sign in separately and see only their own data?

  ● Yes, isolate customers from each other (Recommended) — separate account per customer, a bit more work
  ○ No, start with one internal team — a usable version faster
  ○ You decide — go with the recommended option
  ○ More (I'll describe it) — click this, then type freely
```

- **Translate jargon into outcomes**: ask about "different customers seeing only their own data", not "multi-tenancy / RBAC".
- **Put the recommended option first** and mark it "(Recommended)"; choosing every recommended option must still yield a complete, deliverable result.
- **Always leave escape hatches**: "not sure, go with the recommendation / you decide", plus a free-form "More (I'll describe it)". If the host UI already provides an Other text box, use it directly; otherwise add "More" as the last option.
- Use multi-select only when options can coexist; otherwise always single-select. Batch questions into one round.

## Host support matrix

| Host | Integration | How it takes effect | Clickable questions | Verification status |
| --- | --- | --- | --- | --- |
| **DSH** (DeepSeek Harness) | Standard Host plugin bundle registering `systemPrompt.section` | Always-on system prompt | Native `ask_user_question` tool with clickable options | ✅ Installed on the author's machine with DSH Desktop **0.3.0-rc.5** (`application: applied`); the policy section is injected as a system prompt |
| **Codex** | Managed block written to `$CODEX_HOME/AGENTS.md` + `skills/clarify-right/SKILL.md` | Always-on instructions + discoverable Skill | Native `request_user_input` when available (typically Plan mode); otherwise numbered text card | ⚠️ Paths and formats follow official docs; Codex is not installed on the author's machine, not tested live |
| **WorkBuddy** | User-level Skill at `~/.workbuddy/skills/clarify-right/SKILL.md` | Explicit invocation required (auto-routing did not trigger in testing) | Native WorkBuddy question card: clickable options + "其他补充…" free text | ✅ On WorkBuddy **5.1.3** the skill appears under Installed → User-defined and is enabled. Explicitly choosing `clarify-right` from the `/` menu (Kimi-K3.2-Flash, same game prompt) produced a native card with 2 questions (visual style, device/platform), recommended option first, plus free-text "其他补充…". ❌ Without explicit invocation, auto-routing did not trigger (DeepSeek-V4.1-Flash started writing `index.html` immediately; manually cancelled at minute 6) |

> In one sentence: **all hosts share the same policy body** `core/POLICY.md`; only the injection point and the question-tool name differ, and `scripts/install.mjs` composes them automatically.

## Applicable task types: domain-independent

It governs *how the agent aligns with the user*, not the task domain. Coding, game development, video production, design, copywriting/reports and slide decks all work; only "what counts as a high-impact result fork" differs.

| Task type | Typically asked (only when it changes the result) | Typically not asked (internal implementation) |
| --- | --- | --- |
| Coding / building tools | Who it is for, how big the scope is, deliverable form (demo or production-ready), any reference product or site | Framework, directory structure, naming, code style |
| Making games | Genre/gameplay, which reference game, platform (PC/mobile), single-player or online, art direction, scope | Engine choice (unless the user cares), code structure |
| Making videos | Where it is published, vertical or horizontal, audience, approximate length, style/reference account or film, script/rough cut or final cut | Editing software, bitrate, encoding parameters |
| Design / copy / reports | Audience, occasion, style, reference works, delivery format | Specific tools, font files, layout parameters |

So it is **task-universal** but **host-specific**: it is not a plugin for a game engine or a video editor, and the shipped integrations cover three agents (DSH / Codex / WorkBuddy). Other agents that support the same `SKILL.md` format can reuse the skill text manually, but this repository only provides installation and verification for these three.

## Install

Prerequisite: Node.js ≥ 20. No `npm install` needed — zero dependencies, no network access.

After cloning or downloading the repository, run these from the repository root:

### DSH

```powershell
node scripts/install.mjs dsh
# creates build/clarify-right-dsh/
```

Open DSH → **Plugins → Add plugin** → select the `build/clarify-right-dsh` directory → enable it. It takes effect for new sessions (or the next system-prompt update in an existing session); questions go through `ask_user_question`.

> `build/` is generated and git-ignored; keep it in place (DSH references it as a linked package). After editing the policy, rerun this command to regenerate it; if DSH does not reload automatically, disable and re-enable the plugin in the Plugins page.

### Codex

```powershell
node scripts/install.mjs codex
```

- Writes a managed block delimited by `<!-- clarify-right:begin/end -->` into `~/.codex/AGENTS.md` (or `$CODEX_HOME/AGENTS.md`), **preserving all of your existing content**; repeated runs never append duplicates.
- Copies the skill to `~/.codex/skills/clarify-right/SKILL.md`.
- Open a new Codex session afterwards. For clickable questions use Plan mode (where `request_user_input` is available); other modes automatically fall back to numbered text cards.

### WorkBuddy

```powershell
node scripts/install.mjs workbuddy
```

- Writes `~/.workbuddy/skills/clarify-right/SKILL.md` (`name`, `description`, `agent_created` and the full policy).
- Restart WorkBuddy or refresh the skill list, then confirm it under Skills. If your version reads user skills from another directory, pass the skills root with `--skills-dir <dir>`.
- **Auto-routing proved unreliable on 5.1.3**: a directly sent task did not trigger it (DeepSeek-V4.1-Flash started writing `index.html` immediately). For now, invoke it **explicitly**: type `/` in the composer, select `clarify-right`, then write the task. Verified on this machine with Kimi-K3.2-Flash: WorkBuddy shows its native question card (clickable options, recommended first, free-text "其他补充…", 2 questions in one round). Making it hands-free would require putting a compact policy into WorkBuddy's always-on memory/rules, which is not verified yet.

### Install all three at once

```powershell
node scripts/install.mjs all
```

### Options

| Option | Effect |
| --- | --- |
| `--dry-run` | Print the paths that would be written, write nothing |
| `--uninstall` | Remove what this tool wrote (Codex managed block + skill; WorkBuddy skill; DSH generated build directory) |
| `--home <dir>` | Treat `<dir>` as the home directory (testing or custom layouts) |
| `--skills-dir <dir>` | Override the WorkBuddy skills root |
| `--out <dir>` | Override the DSH bundle output directory |

### Uninstall

```powershell
node scripts/install.mjs --uninstall codex
node scripts/install.mjs --uninstall workbuddy
node scripts/install.mjs --uninstall dsh
```

- Codex: removes the managed block from `AGENTS.md` (your original content is kept as-is) and deletes `skills/clarify-right/`.
- WorkBuddy: deletes `skills/clarify-right/`.
- DSH: the script only deletes the `build/clarify-right-dsh/` it generated; if the plugin is already installed in DSH, also remove **ClarifyRight** in the Plugins page.

## Verification

```powershell
cd clarify-right
node --test
```

Coverage: policy clauses, differences between the three composed policies, Codex install idempotency / preservation of existing content / uninstall, the WorkBuddy skill, DSH bundle manifest and icon, and that `apply()` really registers the system-prompt section.

Manual check (say something like this in any new session):

> "I want to build a customer booking mini-program/website. Please implement it."

Expected: before coding, at most one round (1–2 questions, possibly "any reference product or project?"); options are clickable, the recommended option comes first, and there is a "you decide" option plus "More (I'll describe it)"; after you answer or skip, it proceeds directly without a chain of follow-up questions.

> This is a behavior policy, not a hard interceptor: it makes "asking when it matters, asking few, asking clearly" much more likely, but adherence varies across models/modes; edit `core/POLICY.md` to tune strength and budget.

## Behavior eval

`node --test` checks the installer and policy composition; it cannot answer whether the agent really asks more often when it should and stays quiet when it shouldn't. The repository ships a minimal reproducible behavior eval:

- **Task set**: `eval/tasks.mjs` — 14 Chinese tasks: 7 deliberately ambiguous (should ask) and 7 with clear requirements (should not ask), across coding, game development, video, design and writing.
- **Arms**: `baseline` (ordinary agent instructions) vs `policy` (the full DSH ClarifyRight policy). Both use the same model and the same `ask_user_question` tool schema, and the model only makes its first move.
- **Metrics**: `ambAsk` (asked on ambiguous tasks), `clearNoAsk` (stayed quiet on clear tasks), `forkHit` (first question hit the intended high-impact fork), `budgetOK` (stayed within the question cap), `formatOK` (recommended option first + escape hatches present), `avgQs`.
- **Run it**: `EVAL_API_KEY=... node eval/run.mjs --base-url https://api.deepseek.com/v1 --model deepseek-chat --trials 3`. `node eval/run.mjs --dry-run` makes no request and just prints task count, policy size and environment state. Results go to `eval/results/` (git-ignored).
- **Results (2027-01-01, `deepseek-chat`, 5 iterations, 2 arms × 42 attempts each)**: see [eval/RESULTS.md](eval/RESULTS.md) (Chinese). Confirmation run of the current policy (v3): staying quiet on clear tasks went from 14–24% (baseline) to **71.4%** (policy); budget compliance from 17–29% to **85.7%**; average questions per task from 2.0 to **1.14**; first-question fork hit rate from 85.7–95.2% to **100%**; option-format compliance 33.3% → 51.9% → **70.4%**. Three kinds of clear tasks are still over-asked (typo replacement, return type, ffmpeg title styling); stacking even harder rules (v4) made things worse and was reverted. Metrics are heuristic, cover one model and only the first move. See the eval docs for caveats.

## Context cost

- **DSH**: every request carries `core/POLICY.md` + `core/hosts/dsh.md`, currently about **9.8KB UTF-8** (~3,750 characters, roughly 1.7k–2.8k tokens depending on tokenizer).
- **Codex**: the managed block in `AGENTS.md` is the same ~9.8KB always-on, plus a one-line Skill description (the `SKILL.md` body loads only when the skill triggers).
- **WorkBuddy**: the skill loads only when task routing selects it; the always-on cost is just one description line.
- We keep it always-on for DSH and Codex because the cost of silently missing a high-impact question outweighs carrying this text; if you care more about tokens, delete the examples in section 8 or shorten the wording (keep the Three Gates, budget and exit rules), or temporarily disable the DSH plugin when not needed.

## Repository layout

```text
clarify-right/
├─ core/
│  ├─ POLICY.md            # Shared policy body (single source of truth)
│  └─ hosts/               # Per-host add-ons: tool names, option formats
│     ├─ dsh.md
│     ├─ codex.md
│     └─ workbuddy.md
├─ adapters/dsh/           # DSH Host plugin (bundle sources)
│  ├─ index.js             #   ctx.systemPrompt.section(...)
│  ├─ package.json
│  ├─ cordis.patch.yml
│  ├─ locale/{zh,en}.json
│  ├─ icon.png
│  └─ README.md
├─ assets/                 # brand assets: logo.png (transparent), icon.png, original
├─ scripts/install.mjs     # Compose policy + install/uninstall per host (zero dependencies)
├─ test/clarify-right.test.mjs
├─ test/eval.test.mjs      # Offline tests for eval scoring/aggregation (no network)
├─ eval/
│  ├─ tasks.mjs            # 14 eval tasks (7 ambiguous / 7 clear)
│  ├─ harness.mjs          # prompts, tool schema, scoring and aggregation
│  ├─ run.mjs              # CLI for OpenAI-compatible endpoints (supports --dry-run)
│  ├─ README.md            # metric definitions, usage, interpretation caveats
│  └─ RESULTS.md           # first live eval results and caveats (deepseek-chat)
├─ ci/github-actions.yml   # CI template: copy to .github/workflows/ci.yml to enable
├─ package.json
├─ LICENSE                 # MIT
├─ README.md               # Chinese docs
└─ README.en.md            # English docs (this file)
```

## Customize

1. Edit `core/POLICY.md` (shared rules, budget, example wording) or `core/hosts/*.md` (host-specific tool names / UI differences).
2. Rerun the matching installer: `node scripts/install.mjs dsh|codex|workbuddy`.
3. To control "how many questions", change the numbers in section 5 of `core/POLICY.md`; to make the policy stricter/looser, adjust the wording of the Three Gates.

Why a plugin for DSH but a skill/instructions for the other two? DSH has a formal Host plugin and an always-on system-prompt channel; Codex's reliable user-wide always-on channel is `AGENTS.md`, with structured questions via built-in `request_user_input`; WorkBuddy exposes no public, stable always-on injection API, so an automatically routed user-level Skill is the least intrusive integration. None of the three needs a long-running MCP server, so this plugin has no background process, no network access and no extra token round-trips.

## Known limitations

- This is a **behavioral constraint (prompt policy)**, not a program-level interceptor; the agent may still occasionally skip a question, over-ask or phrase one poorly. It reduces structural misalignment, not guarantees perfection on every turn. The behavioral benefit now has multi-round quantification (see [eval/RESULTS.md](eval/RESULTS.md)), but it covers only one model's first move with heuristic metrics and does not prove final deliverable quality.
- Real clickable "ticking" requires the host itself to provide a structured question UI. DSH has native `ask_user_question`; Codex's `request_user_input` availability depends on version and mode (typically Plan mode); WorkBuddy depends on its version; without any of these, it falls back to numbered text cards.
- Whether you can type immediately after choosing "More (I'll describe it)" depends on whether the host question UI offers free-form input; if not, the model asks you to add one sentence directly in the chat — still just one sentence.
- WorkBuddy skills are auto-routed and may not be selected every time; use global memory/rules instead if needed (see above).
- Automated tests pass on Windows (Node 24); the CI template (`ci/github-actions.yml`) covers Ubuntu/Windows × Node 20/22/24 and can be enabled by copying it to `.github/workflows/ci.yml` (the token or account used for the commit needs `workflow` permission). The Codex adapter has only static/unit verification because Codex is not installed. On WorkBuddy 5.1.3, skill installation/listing/enablement are verified; with explicit `/` invocation it shows native clickable questions and stays within 2 questions per round, but **auto-routing does not trigger without explicit invocation**. So WorkBuddy currently needs manual skill selection, or an always-on memory/rules approach that is not verified yet.

## License

[MIT](./LICENSE)

References: Codex [Agent Skills](https://developers.openai.com/codex/skills) / [MCP](https://developers.openai.com/codex/mcp) docs; WorkBuddy official [MCP guide](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/MCP-Guide) and [Skills practice](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Practice-Cases/Practice-Eight).
