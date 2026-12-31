import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

import {
  BLOCK_BEGIN,
  BLOCK_END,
  REPO_ROOT,
  buildDsh,
  composePolicy,
  composeSkill,
  installCodex,
  installWorkbuddy,
  uninstallCodex,
  uninstallWorkbuddy,
} from '../scripts/install.mjs';

const CORE = readFileSync(path.join(REPO_ROOT, 'core', 'POLICY.md'), 'utf8');

function tempDir(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'clarify-right-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('core policy keeps the three gates, budget, reference prompt and escape hatches', () => {
  for (const needle of [
    '影响可感知结果',
    '确实不止一种合理解释',
    '现在问最划算',
    '三条缺一不可',
    '普通名词',
    '参考项目',
    '最多 2 轮',
    '小改动/小问题：0–1 题',
    '不确定，按推荐做',
    '更多（我来补充）',
    '别问了',
    '引擎',
    '竖屏',
    '参考游戏',
    '适用范围与优先级',
    '冲突时以优先级更高的一方为准',
    '或这是需求已明确的小脚本',
    '已经给出明确动作的局部修改',
    '标题位置、配色、字体',
    '选项固定用这个结构',
  ]) {
    assert.ok(CORE.includes(needle), `core policy should mention: ${needle}`);
  }
  assert.ok(CORE.length < 8000, 'core policy should stay compact enough for an always-on prompt');
});

test('each host add-on names its structured question tool or fallback', () => {
  const dsh = composePolicy('dsh');
  const codex = composePolicy('codex');
  const workbuddy = composePolicy('workbuddy');
  assert.ok(dsh.startsWith(CORE.trim()));
  assert.match(dsh, /ask_user_question/);
  assert.match(dsh, /更多（我来补充）/);
  assert.match(dsh, /最后一项永远是/);
  assert.match(dsh, /禁止调用/);
  assert.match(codex, /request_user_input/);
  assert.match(codex, /\(Recommended\)/);
  assert.match(codex, /纯文本选择卡片/);
  assert.match(workbuddy, /WorkBuddy 宿主说明/);
  assert.match(workbuddy, /纯文本选择卡片/);
});

test('skill frontmatter is valid for Codex and carries agent_created for WorkBuddy', () => {
  const codexSkill = composeSkill('codex');
  assert.ok(codexSkill.startsWith('---\nname: clarify-right\ndescription: "'));
  assert.match(codexSkill, /\n---\n\n# 恰问/);
  assert.ok(!codexSkill.includes('agent_created'));
  const workbuddySkill = composeSkill('workbuddy');
  assert.match(workbuddySkill, /agent_created: true/);
  assert.match(workbuddySkill, /request_user_input|向用户提问/);
});

test('Codex install is idempotent, preserves user content, and uninstall restores it', (t) => {
  const home = tempDir(t);
  const codexDir = path.join(home, '.codex');
  mkdirSync(codexDir, { recursive: true });
  const agentsPath = path.join(codexDir, 'AGENTS.md');
  const userContent = '# 我的全局规则\n\n- 用中文回答\n- 不要格式化无关文件\n';
  writeFileSync(agentsPath, userContent, 'utf8');

  const first = installCodex({ home });
  assert.equal(first.agentsPath, agentsPath);
  const afterFirst = readFileSync(agentsPath, 'utf8');
  assert.ok(afterFirst.includes(userContent.trim()));
  assert.ok(afterFirst.includes(BLOCK_BEGIN));
  assert.ok(afterFirst.includes(BLOCK_END));
  assert.match(afterFirst, /request_user_input/);
  assert.ok(existsSync(first.skillPath));
  assert.match(readFileSync(first.skillPath, 'utf8'), /name: clarify-right/);

  const second = installCodex({ home });
  assert.equal(readFileSync(agentsPath, 'utf8'), afterFirst, 'second install must not duplicate or rewrite');
  assert.equal(second.changed, false);

  const removed = uninstallCodex({ home });
  assert.equal(removed.changed, true);
  assert.equal(readFileSync(agentsPath, 'utf8'), userContent);
  assert.equal(existsSync(path.join(codexDir, 'skills', 'clarify-right')), false);
});

test('Codex install creates AGENTS.md from scratch and uninstall leaves it empty', (t) => {
  const home = tempDir(t);
  const result = installCodex({ home });
  assert.ok(existsSync(result.agentsPath));
  assert.ok(readFileSync(result.agentsPath, 'utf8').startsWith(BLOCK_BEGIN));
  uninstallCodex({ home });
  assert.equal(readFileSync(result.agentsPath, 'utf8'), '');
});

test('Codex dry-run writes nothing', (t) => {
  const home = tempDir(t);
  const result = installCodex({ home, dryRun: true });
  assert.equal(existsSync(result.agentsPath), false);
  assert.equal(existsSync(result.skillPath), false);
});

test('WorkBuddy skill install is idempotent and removable', (t) => {
  const home = tempDir(t);
  const first = installWorkbuddy({ home });
  assert.equal(first.skillPath, path.join(home, '.workbuddy', 'skills', 'clarify-right', 'SKILL.md'));
  const content = readFileSync(first.skillPath, 'utf8');
  assert.match(content, /^---\nname: clarify-right\n/);
  assert.match(content, /agent_created: true/);
  assert.match(content, /WorkBuddy 宿主说明/);
  const second = installWorkbuddy({ home });
  assert.equal(second.changed, false);
  const removed = uninstallWorkbuddy({ home });
  assert.equal(removed.changed, true);
  assert.equal(existsSync(path.join(home, '.workbuddy', 'skills', 'clarify-right')), false);
});

test('DSH build produces a self-contained bundle that registers the prompt section', async (t) => {
  const out = path.join(tempDir(t), 'bundle');
  const { dir } = buildDsh({ outDir: out });
  assert.equal(dir, out);

  const manifest = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  assert.equal(manifest.name, '@local/clarify-right-dsh');
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml');
  assert.ok(manifest.exports['./icon']);
  assert.ok(manifest.files.includes('policy.md'));
  assert.ok(existsSync(path.join(dir, 'cordis.patch.yml')));
  assert.ok(existsSync(path.join(dir, 'locale', 'zh.json')));
  assert.ok(existsSync(path.join(dir, 'locale', 'en.json')));

  const zh = JSON.parse(readFileSync(path.join(dir, 'locale', 'zh.json'), 'utf8'));
  assert.match(zh.meta.title, /恰问/);
  assert.match(zh.meta.description, /ask_user_question/);

  const iconPath = path.join(dir, 'icon.png');
  assert.ok(existsSync(iconPath));
  assert.ok(statSync(iconPath).size < 256 * 1024);
  const icon = readFileSync(iconPath);
  assert.deepEqual([...icon.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(icon.readUInt32BE(16), 128, 'icon width');
  assert.equal(icon.readUInt32BE(20), 128, 'icon height');
  assert.equal(manifest.exports['./icon'], './icon.png');

  const patch = readFileSync(path.join(dir, 'cordis.patch.yml'), 'utf8');
  assert.match(patch, /name: '@local\/clarify-right-dsh'/);
  assert.match(patch, /id: clarify-right/);

  const policy = readFileSync(path.join(dir, 'policy.md'), 'utf8');
  assert.equal(policy, composePolicy('dsh'));

  const mod = await import(pathToFileURL(path.join(dir, 'index.js')).href);
  assert.deepEqual(mod.inject, ['systemPrompt']);
  const seen = { sections: [], effects: 0, disposed: false };
  mod.apply({
    effect(fn) {
      seen.effects += 1;
      const dispose = fn();
      return () => dispose();
    },
    systemPrompt: {
      section(section) {
        seen.sections.push(section);
        return () => { seen.disposed = true; };
      },
    },
  });
  assert.equal(seen.effects, 1);
  assert.equal(seen.sections.length, 1);
  const section = seen.sections[0];
  assert.equal(section.name, 'clarify-right:policy');
  assert.equal(section.text, composePolicy('dsh').trim());
  assert.equal(section.interpolate, false);
  assert.ok(Number.isFinite(section.order));
  assert.match(section.text, /ask_user_question/);
});

test('CLI dry-run and help run without touching the real home', (t) => {
  const home = tempDir(t);
  const cli = path.join(REPO_ROOT, 'scripts', 'install.mjs');
  const env = { ...process.env, CODEX_HOME: path.join(home, 'should-not-be-used'), WORKBUDDY_HOME: path.join(home, 'nope') };
  const dry = spawnSync(process.execPath, [cli, 'codex', 'workbuddy', '--dry-run', '--home', home], { encoding: 'utf8', env });
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /AGENTS\.md block/);
  assert.equal(existsSync(path.join(home, '.codex')), false);
  assert.equal(existsSync(path.join(home, '.workbuddy')), false);
  const help = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /ClarifyRight installer/);
  const bad = spawnSync(process.execPath, [cli, 'nope', '--home', home], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Unknown host/);
});
