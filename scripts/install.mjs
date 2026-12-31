#!/usr/bin/env node
/**
 * ClarifyRight installer: composes the shared policy for each host and writes it
 * into that host's extension location. Zero runtime dependencies.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..');

const SKILL_NAME = 'clarify-right';
export const BLOCK_BEGIN = '<!-- clarify-right:begin -->';
export const BLOCK_END = '<!-- clarify-right:end -->';

const SKILL_DESCRIPTION = '恰问（ClarifyRight）：开始或推进项目、产品、功能、设计、内容交付时，只在真正影响最终结果且存在多种合理解释的分叉点，用极少量通俗的选项问题向用户确认（含参考产品），避免一路做完才发现不是用户想要的。';
const HOSTS = ['dsh', 'codex', 'workbuddy'];

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertHost(host) {
  if (!HOSTS.includes(host)) throw new Error(`Unknown host "${host}". Expected one of: ${HOSTS.join(', ')}`);
}

/** Fallback rule for hosts without a live system-prompt channel. */
export function composePolicy(host) {
  assertHost(host);
  const core = readFileSync(path.join(REPO_ROOT, 'core', 'POLICY.md'), 'utf8').trim();
  const addon = readFileSync(path.join(REPO_ROOT, 'core', 'hosts', `${host}.md`), 'utf8').trim();
  return `${core}\n\n${addon}\n`;
}

/** Portable Agent Skill (SKILL.md) body for Codex and WorkBuddy. */
export function composeSkill(host) {
  assertHost(host);
  const lines = ['---', `name: ${SKILL_NAME}`, `description: "${SKILL_DESCRIPTION}"`];
  if (host === 'workbuddy') lines.push('agent_created: true');
  lines.push('---', '');
  return `${lines.join('\n')}\n${composePolicy(host)}`;
}

function codexRoot(options) {
  if (options.codexHome) return path.resolve(options.codexHome);
  if (options.home) return path.join(options.home, '.codex');
  return process.env.CODEX_HOME || path.join(os.homedir(), '.codex');
}

function workbuddySkillsRoot(options) {
  if (options.skillsDir) return options.skillsDir;
  if (options.home) return path.join(options.home, '.workbuddy', 'skills');
  const base = process.env.WORKBUDDY_HOME || path.join(os.homedir(), '.workbuddy');
  return path.join(base, 'skills');
}

function dshBuildDir(options) {
  return options.outDir ? path.resolve(options.outDir) : path.join(REPO_ROOT, 'build', 'clarify-right-dsh');
}

function codexBlock() {
  return `${BLOCK_BEGIN}\n${composePolicy('codex').trim()}\n${BLOCK_END}`;
}

/** Codex: managed block in <codex-home>/AGENTS.md + optional skill copy. */
export function installCodex(options = {}) {
  const root = codexRoot(options);
  const agentsPath = path.join(root, 'AGENTS.md');
  const skillPath = path.join(root, 'skills', SKILL_NAME, 'SKILL.md');
  const current = existsSync(agentsPath) ? readFileSync(agentsPath, 'utf8') : '';
  const eol = current.includes('\r\n') ? '\r\n' : '\n';
  const block = codexBlock().replace(/\n/g, eol);
  const marker = `${escapeRegExp(BLOCK_BEGIN)}[\\s\\S]*?${escapeRegExp(BLOCK_END)}`;
  let next;
  if (new RegExp(marker).test(current)) {
    let replaced = false;
    next = current.replace(new RegExp(marker, 'g'), () => {
      if (replaced) return '';
      replaced = true;
      return block;
    });
  } else {
    const trimmed = current.replace(/\s+$/, '');
    next = trimmed ? `${trimmed}${eol}${eol}${block}${eol}` : `${block}${eol}`;
  }
  const skill = composeSkill('codex');
  let changed = false;
  if (!options.dryRun) {
    if (next !== current) {
      mkdirSync(path.dirname(agentsPath), { recursive: true });
      writeFileSync(agentsPath, next, 'utf8');
      changed = true;
    }
    mkdirSync(path.dirname(skillPath), { recursive: true });
    const previousSkill = existsSync(skillPath) ? readFileSync(skillPath, 'utf8') : null;
    if (previousSkill !== skill) {
      writeFileSync(skillPath, skill, 'utf8');
      changed = true;
    }
  }
  return { agentsPath, skillPath, changed, dryRun: Boolean(options.dryRun) };
}

export function uninstallCodex(options = {}) {
  const root = codexRoot(options);
  const agentsPath = path.join(root, 'AGENTS.md');
  const skillDir = path.join(root, 'skills', SKILL_NAME);
  let changed = false;
  if (existsSync(agentsPath)) {
    const current = readFileSync(agentsPath, 'utf8');
    const wrapped = new RegExp(`(?:\\r?\\n)*${escapeRegExp(BLOCK_BEGIN)}[\\s\\S]*?${escapeRegExp(BLOCK_END)}(?:\\r?\\n)*`, 'g');
    if (new RegExp(wrapped.source).test(current)) {
      const eol = current.includes('\r\n') ? '\r\n' : '\n';
      let next = current.replace(wrapped, eol);
      if (next.trim() === '') next = '';
      if (next !== current) {
        if (!options.dryRun) writeFileSync(agentsPath, next, 'utf8');
        changed = true;
      }
    }
  }
  if (existsSync(skillDir)) {
    if (!options.dryRun) rmSync(skillDir, { recursive: true, force: true });
    changed = true;
  }
  return { agentsPath, skillDir, changed, dryRun: Boolean(options.dryRun) };
}

/** WorkBuddy: installs a user-level skill. */
export function installWorkbuddy(options = {}) {
  const skillsRoot = workbuddySkillsRoot(options);
  const skillDir = path.join(skillsRoot, SKILL_NAME);
  const skillPath = path.join(skillDir, 'SKILL.md');
  const skill = composeSkill('workbuddy');
  const previous = existsSync(skillPath) ? readFileSync(skillPath, 'utf8') : null;
  const changed = previous !== skill;
  if (changed && !options.dryRun) {
    mkdirSync(skillDir, { recursive: true });
    writeFileSync(skillPath, skill, 'utf8');
  }
  return { skillsRoot, skillDir, skillPath, changed, dryRun: Boolean(options.dryRun) };
}

export function uninstallWorkbuddy(options = {}) {
  const skillsRoot = workbuddySkillsRoot(options);
  const skillDir = path.join(skillsRoot, SKILL_NAME);
  const existed = existsSync(skillDir);
  if (existed && !options.dryRun) rmSync(skillDir, { recursive: true, force: true });
  return { skillsRoot, skillDir, changed: existed, dryRun: Boolean(options.dryRun) };
}

/** DSH: builds a self-contained bundle directory that can be added in Plugin Manager. */
export function buildDsh(options = {}) {
  const dir = dshBuildDir(options);
  if (!options.dryRun) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    cpSync(path.join(REPO_ROOT, 'adapters', 'dsh'), dir, { recursive: true });
    writeFileSync(path.join(dir, 'policy.md'), composePolicy('dsh'), 'utf8');
  }
  return { dir, dryRun: Boolean(options.dryRun) };
}

export function uninstallDsh(options = {}) {
  const dir = dshBuildDir(options);
  const existed = existsSync(dir);
  if (existed && !options.dryRun) rmSync(dir, { recursive: true, force: true });
  return { dir, changed: existed, dryRun: Boolean(options.dryRun) };
}

function needValue(argv, index, flag) {
  const value = argv[index];
  if (value === undefined || value === '') throw new Error(`Option ${flag} needs a value`);
  return value;
}

function parseArgs(argv) {
  const options = { hosts: [], dryRun: false, uninstall: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--uninstall') options.uninstall = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--home') options.home = path.resolve(needValue(argv, ++index, arg));
    else if (arg === '--skills-dir') options.skillsDir = path.resolve(needValue(argv, ++index, arg));
    else if (arg === '--out') options.outDir = path.resolve(needValue(argv, ++index, arg));
    else if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
    else options.hosts.push(arg);
  }
  return options;
}

function printHelp() {
  console.log(`恰问 ClarifyRight installer

Usage:
  node scripts/install.mjs <host...> [options]
  node scripts/install.mjs --uninstall <host...> [options]

Hosts:
  dsh         Build build/clarify-right-dsh, then add that directory in DSH's plugin manager
  codex       Add a managed block to <CODEX_HOME>/AGENTS.md (default ~/.codex) + install a skill
  workbuddy   Install the skill to ~/.workbuddy/skills/clarify-right/SKILL.md
  all         All three hosts

Options:
  --dry-run           Show planned paths without writing anything
  --uninstall         Remove what this installer wrote (never touches DSH's profile)
  --home <dir>        Use <dir> as the home directory (testing / custom layouts)
  --skills-dir <dir>  Override the WorkBuddy skills root
  --out <dir>         Override the DSH build directory
  -h, --help          Show this help
`);
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    printHelp();
    return 0;
  }
  if (options.hosts.length === 0) {
    printHelp();
    return 0;
  }
  const hosts = options.hosts.includes('all') ? [...HOSTS] : [...new Set(options.hosts)];
  for (const host of hosts) {
    assertHost(host);
    if (options.uninstall) {
      const result = host === 'dsh'
        ? uninstallDsh(options)
        : host === 'codex' ? uninstallCodex(options) : uninstallWorkbuddy(options);
      const target = result.dir ?? result.skillDir;
      console.log(`[uninstall:${host}] ${result.changed ? (options.dryRun ? 'would remove' : 'removed') : 'not installed'} — ${target}`);
      if (host === 'dsh') console.log('  如果已在 DSH 插件管理中安装本插件，请到「插件」页移除它。');
      continue;
    }
    if (host === 'dsh') {
      const result = buildDsh(options);
      console.log(`[dsh] ${options.dryRun ? 'would build' : 'built'} bundle: ${result.dir}`);
      console.log('  下一步：在 DSH 打开「插件 → 添加插件」，选择上面的目录；安装后新开会话生效。');
      continue;
    }
    if (host === 'codex') {
      const result = installCodex(options);
      console.log(`[codex] AGENTS.md block: ${result.agentsPath}`);
      console.log(`[codex] skill: ${result.skillPath}`);
      console.log(options.dryRun ? '  (dry-run, nothing written)' : '  新开 Codex 会话生效；Plan 模式下可用 request_user_input 点选。');
      continue;
    }
    const result = installWorkbuddy(options);
    console.log(`[workbuddy] skill: ${result.skillPath}`);
    console.log(options.dryRun ? '  (dry-run, nothing written)' : '  重启 WorkBuddy 或刷新技能列表，在「技能」中确认已安装。');
  }
  return 0;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
const selfPath = fileURLToPath(import.meta.url);
const invokedDirectly = invokedPath !== '' && (process.platform === 'win32'
  ? invokedPath.toLowerCase() === selfPath.toLowerCase()
  : invokedPath === selfPath);

if (invokedDirectly) {
  main().catch((error) => {
    console.error(`错误: ${error.message}`);
    process.exitCode = 1;
  });
}
