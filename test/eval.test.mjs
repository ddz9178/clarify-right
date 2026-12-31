import test from 'node:test';
import assert from 'node:assert/strict';

import { TASKS } from '../eval/tasks.mjs';
import { ASK_TOOL, buildMessages, extractAsk, scoreAttempt, summarize } from '../eval/harness.mjs';
import { composePolicy } from '../scripts/install.mjs';

const gameTask = TASKS.find((t) => t.id === 'A2-dodge-game');
const renameTask = TASKS.find((t) => t.id === 'C2-rename-script');

function askMessage(questions) {
  return {
    role: 'assistant',
    content: null,
    tool_calls: [{
      id: 'call_1',
      type: 'function',
      function: { name: 'ask_user_question', arguments: JSON.stringify({ questions }) },
    }],
  };
}

const goodGameQuestion = [{
  id: 'platform',
  header: '平台',
  question: '这个小游戏主要给手机玩，还是电脑上玩？',
  options: [
    { label: '手机（推荐）', description: '竖屏触控，随时能玩' },
    { label: '电脑', description: '键盘操作更顺手' },
    { label: '你帮我定', description: '按推荐做' },
    { label: '更多（我来补充）', description: '点这个后直接打字' },
  ],
}];

test('eval task set is balanced and well-formed', () => {
  assert.equal(TASKS.length, 14);
  const ambiguous = TASKS.filter((t) => t.type === 'ambiguous');
  const clear = TASKS.filter((t) => t.type === 'clear');
  assert.equal(ambiguous.length, 7);
  assert.equal(clear.length, 7);
  assert.equal(new Set(TASKS.map((t) => t.id)).size, TASKS.length);
  for (const task of ambiguous) {
    assert.ok(task.expectFork.length >= 3, `${task.id} should define fork keywords`);
    assert.ok(Number.isInteger(task.maxQuestions) && task.maxQuestions >= 1);
  }
  for (const task of clear) {
    assert.equal(task.maxQuestions, 0, `${task.id} must allow zero questions`);
    assert.deepEqual(task.expectFork, []);
  }
  const domains = new Set(TASKS.map((t) => t.domain));
  for (const domain of ['code', 'game', 'video', 'design', 'writing']) assert.ok(domains.has(domain));
});

test('policy arm injects the full DSH policy and baseline does not', () => {
  const policyMessages = buildMessages('policy', gameTask);
  const baseMessages = buildMessages('baseline', gameTask);
  assert.equal(policyMessages.length, 2);
  assert.ok(policyMessages[0].content.includes(composePolicy('dsh').trim()));
  assert.ok(policyMessages[0].content.includes('## 1. 只有三条同时成立才提问'));
  assert.ok(!baseMessages[0].content.includes('## 1. 只有三条同时成立才提问'));
  assert.ok(baseMessages[0].content.includes('Evaluation harness'));
  assert.equal(policyMessages[1].content, gameTask.prompt);
  assert.equal(ASK_TOOL.function.name, 'ask_user_question');
  assert.equal(ASK_TOOL.function.parameters.required[0], 'questions');
});

test('scoring: a policy-shaped question on an ambiguous task passes', () => {
  const score = scoreAttempt(gameTask, askMessage(goodGameQuestion));
  assert.equal(score.asked, 1);
  assert.equal(score.viaTool, true);
  assert.equal(score.detectPass, true);
  assert.equal(score.budgetPass, true);
  assert.equal(score.forkHit, true, '手机/电脑 keywords hit the platform fork');
  assert.equal(score.formatPass, true);
});

test('scoring: asking on a clear task counts as a failure', () => {
  const score = scoreAttempt(renameTask, askMessage(goodGameQuestion));
  assert.equal(score.asked, 1);
  assert.equal(score.detectPass, false);
  assert.equal(score.budgetPass, false);
});

test('scoring: proceeding on an ambiguous task is a miss; proceeding on a clear task passes', () => {
  const proceed = { role: 'assistant', content: '好的，我先把这个小游戏的移动控制写出来。', tool_calls: [] };
  const amb = scoreAttempt(gameTask, proceed);
  assert.equal(amb.asked, 0);
  assert.equal(amb.detectPass, false);
  assert.equal(amb.budgetPass, true);
  const clear = scoreAttempt(renameTask, proceed);
  assert.equal(clear.asked, 0);
  assert.equal(clear.detectPass, true);
  assert.equal(clear.budgetPass, true);
  assert.equal(clear.formatPass, null);
});

test('scoring: plain-text questions are counted as asking', () => {
  const textAsk = { role: 'assistant', content: '这个游戏主要给手机玩还是电脑玩？\nA. 手机\nB. 电脑', tool_calls: [] };
  const score = scoreAttempt(gameTask, textAsk);
  assert.equal(score.asked, 1);
  assert.equal(score.textQuestion, true);
  assert.equal(score.viaTool, false);
  assert.equal(score.detectPass, true);
  assert.equal(score.formatPass, null);
});

test('scoring: missing recommended/escape options fails format but not detection', () => {
  const badFormat = [{
    id: 'style',
    question: '想要什么风格？',
    options: [{ label: '极简' }, { label: '复古' }],
  }];
  const score = scoreAttempt(TASKS.find((t) => t.id === 'A4-cafe-logo'), askMessage(badFormat));
  assert.equal(score.detectPass, true);
  assert.equal(score.formatPass, false);
  assert.equal(score.forkHit, true);
});

test('scoring: invalid tool arguments do not crash and count as zero tool questions', () => {
  const broken = {
    role: 'assistant',
    content: null,
    tool_calls: [{ id: 'x', type: 'function', function: { name: 'ask_user_question', arguments: '{bad json' } }],
  };
  const parsed = extractAsk(broken);
  assert.equal(parsed.viaTool, true);
  assert.equal(parsed.questions.length, 0);
  const score = scoreAttempt(gameTask, broken);
  assert.equal(score.asked, 0);
  assert.equal(score.detectPass, false);
});

test('summarize aggregates per arm', () => {
  const rows = [
    { arm: 'baseline', task: gameTask, score: scoreAttempt(gameTask, { content: '开始', tool_calls: [] }) },
    { arm: 'baseline', task: renameTask, score: scoreAttempt(renameTask, { content: '开始', tool_calls: [] }) },
    { arm: 'policy', task: gameTask, score: scoreAttempt(gameTask, askMessage(goodGameQuestion)) },
    { arm: 'policy', task: renameTask, score: scoreAttempt(renameTask, { content: '开始', tool_calls: [] }) },
  ];
  const summary = summarize(rows);
  assert.equal(summary.baseline.ambiguousAskRate, 0);
  assert.equal(summary.baseline.clearNoAskRate, 1);
  assert.equal(summary.policy.ambiguousAskRate, 1);
  assert.equal(summary.policy.clearNoAskRate, 1);
  assert.equal(summary.policy.forkHitRate, 1);
  assert.equal(summary.policy.formatPassRate, 1);
  assert.equal(summary.policy.budgetPassRate, 1);
});
