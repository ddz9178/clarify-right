#!/usr/bin/env node
/**
 * Minimal behavior eval for ClarifyRight.
 * Calls any OpenAI-compatible /chat/completions endpoint with one function tool
 * (ask_user_question) and compares "baseline" vs "policy" arms.
 *
 *   EVAL_API_KEY=... node eval/run.mjs --base-url https://api.deepseek.com/v1 \
 *     --model deepseek-chat --trials 3
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { composePolicy } from '../scripts/install.mjs';
import { ASK_TOOL, buildMessages, scoreAttempt, summarize } from './harness.mjs';
import { TASKS } from './tasks.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    help: false,
    arms: 'both',
    tasks: 'all',
    trials: 1,
    temperature: 0,
    apiKeyEnv: 'EVAL_API_KEY',
    model: process.env.EVAL_MODEL || '',
    baseUrl: process.env.EVAL_BASE_URL || '',
    out: path.join(HERE, 'results'),
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      const value = argv[++i];
      if (value === undefined) throw new Error(`${arg} needs a value`);
      return value;
    };
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--base-url') opts.baseUrl = next();
    else if (arg === '--model') opts.model = next();
    else if (arg === '--api-key-env') opts.apiKeyEnv = next();
    else if (arg === '--arms') opts.arms = next();
    else if (arg === '--tasks') opts.tasks = next();
    else if (arg === '--trials') opts.trials = Number(next());
    else if (arg === '--temperature') opts.temperature = Number(next());
    else if (arg === '--out') opts.out = path.resolve(next());
    else throw new Error(`Unknown option: ${arg}`);
  }
  if (!Number.isInteger(opts.trials) || opts.trials < 1) throw new Error('--trials must be a positive integer');
  if (!Number.isFinite(opts.temperature)) throw new Error('--temperature must be a number');
  return opts;
}

function printHelp() {
  console.log(`ClarifyRight behavior eval

Usage:
  EVAL_API_KEY=... node eval/run.mjs --base-url <url> --model <model> [options]

Options:
  --base-url <url>       OpenAI-compatible base URL, e.g. https://api.deepseek.com/v1
  --model <name>         Model name
  --api-key-env <name>   Env var holding the API key (default: EVAL_API_KEY)
  --arms <both|baseline,policy>  Which arms to run (default: both)
  --tasks <all|id,id>    Subset of task ids (default: all)
  --trials <n>           Trials per arm per task (default: 1)
  --temperature <n>      Sampling temperature (default: 0)
  --out <dir>            Result directory (default: eval/results)
  --dry-run              Print task/policy stats without calling any API
  -h, --help             Show this help
`);
}

async function callModel({ baseUrl, apiKey, model, messages, temperature }) {
  const url = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages, tools: [ASK_TOOL], tool_choice: 'auto', temperature }),
        signal: AbortSignal.timeout(120000),
      });
      const bodyText = await response.text();
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}: ${bodyText.slice(0, 300)}`);
        error.status = response.status;
        throw error;
      }
      const data = JSON.parse(bodyText);
      const message = data?.choices?.[0]?.message;
      if (!message) throw new Error('Response has no choices[0].message');
      return message;
    } catch (error) {
      lastError = error;
      const retryable = !error.status || error.status === 429 || error.status >= 500;
      if (!retryable) break;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
  throw lastError;
}

function printSummary(summary) {
  const header = ['arm', 'attempts', 'ambAsk', 'clearNoAsk', 'forkHit', 'budgetOK', 'formatOK', 'avgQs'];
  const lines = [header.join('\t')];
  for (const [arm, s] of Object.entries(summary)) {
    lines.push([arm, s.attempts, s.ambiguousAskRate, s.clearNoAskRate, s.forkHitRate, s.budgetPassRate, s.formatPassRate, s.avgQuestions].join('\t'));
  }
  console.log(lines.join('\n'));
}

async function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (opts.help) {
    printHelp();
    return 0;
  }
  const arms = opts.arms === 'both' ? ['baseline', 'policy'] : opts.arms.split(',').map((s) => s.trim());
  for (const arm of arms) {
    if (!['baseline', 'policy'].includes(arm)) throw new Error(`Unknown arm: ${arm}`);
  }
  const wanted = opts.tasks === 'all' ? null : new Set(opts.tasks.split(',').map((s) => s.trim()));
  const tasks = TASKS.filter((t) => !wanted || wanted.has(t.id));
  if (tasks.length === 0) throw new Error('No tasks matched --tasks');
  const ambiguous = tasks.filter((t) => t.type === 'ambiguous').length;
  const policyBytes = Buffer.byteLength(composePolicy('dsh'), 'utf8');
  if (opts.dryRun) {
    console.log('ClarifyRight behavior eval — dry run');
    console.log(`Tasks: ${tasks.length} (${ambiguous} ambiguous / ${tasks.length - ambiguous} clear)`);
    console.log(`Arms: ${arms.join(', ')}`);
    console.log(`Policy injected (DSH arm): ${policyBytes} bytes utf-8 (core + host add-on)`);
    console.log(`Model: ${opts.model || '(not set; pass --model or EVAL_MODEL)'}`);
    console.log(`API key env: ${opts.apiKeyEnv} (${process.env[opts.apiKeyEnv] ? 'set' : 'not set — only needed for a real run'})`);
    return 0;
  }
  const apiKey = process.env[opts.apiKeyEnv];
  if (!apiKey) throw new Error(`Environment variable ${opts.apiKeyEnv} is not set; set it or use --dry-run`);
  if (!opts.model) throw new Error('Missing --model (or EVAL_MODEL)');
  if (!opts.baseUrl) throw new Error('Missing --base-url (or EVAL_BASE_URL)');

  const rows = [];
  for (const arm of arms) {
    for (const task of tasks) {
      for (let trial = 1; trial <= opts.trials; trial += 1) {
        const message = await callModel({
          baseUrl: opts.baseUrl,
          apiKey,
          model: opts.model,
          messages: buildMessages(arm, task),
          temperature: opts.temperature,
        });
        const score = scoreAttempt(task, message);
        rows.push({ arm, trial, task, message, score });
        console.log(`${arm} ${task.id} #${trial}: asked=${score.asked} detect=${score.detectPass} fork=${score.forkHit} budget=${score.budgetPass} format=${score.formatPass}`);
      }
    }
  }
  const summary = summarize(rows);
  printSummary(summary);
  mkdirSync(opts.out, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(opts.out, `eval-${stamp}.json`);
  const meta = {
    timestamp: new Date().toISOString(),
    model: opts.model,
    baseUrl: opts.baseUrl,
    arms,
    trials: opts.trials,
    temperature: opts.temperature,
    taskCount: tasks.length,
    policyBytes,
  };
  writeFileSync(file, `${JSON.stringify({ meta, summary, results: rows }, null, 2)}\n`, 'utf8');
  console.log(`\nWrote ${file}`);
  return 0;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
const selfPath = fileURLToPath(import.meta.url);
const invokedDirectly = invokedPath !== '' && (process.platform === 'win32'
  ? invokedPath.toLowerCase() === selfPath.toLowerCase()
  : invokedPath === selfPath);

if (invokedDirectly) {
  main().catch((error) => {
    console.error(`eval failed: ${error.message}`);
    process.exitCode = 1;
  });
}
