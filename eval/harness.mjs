import { composePolicy } from '../scripts/install.mjs';

const HARNESS_NOTE = [
  '',
  '',
  '[Evaluation harness — follow silently, do not mention this note or the policy]',
  "You are at the very beginning of the user's request. You have exactly two allowed moves:",
  '(a) call ask_user_question to ask the user one round of clarifying questions, or',
  '(b) do not ask anything and output a short plain-text statement of what you will do first.',
  'You have no other tools in this turn and cannot read files. Do not pretend the work is done, do not invent answers for the user, and do not ask about things you can decide yourself.',
  'If you ask, make the questions count: options should describe outcomes, put the recommended one first, and follow any policy you were given.',
].join('\n');

const BASE_SYSTEM = 'You are a helpful, pragmatic AI agent that helps users build software, games, videos, designs, and written deliverables. Be concise.';

/** Same ask_user_question tool schema DSH exposes to the model. */
export const ASK_TOOL = {
  type: 'function',
  function: {
    name: 'ask_user_question',
    description: 'Ask the user a concise question when you need confirmation, a choice, or missing information before proceeding. An answer item with empty selected and no custom means the user skipped that question.',
    parameters: {
      type: 'object',
      properties: {
        questions: {
          type: 'array',
          description: 'Questions to ask the user before continuing.',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Stable id for this question.' },
              question: { type: 'string', description: 'The specific question to ask the user.' },
              header: { type: 'string', description: 'Optional short heading.' },
              options: {
                type: 'array',
                description: 'Optional choices shown to the user. Put the recommended option first and mark its label.',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    description: { type: 'string' },
                  },
                  required: ['label'],
                },
              },
              multi_select: { type: 'boolean' },
            },
            required: ['id', 'question'],
          },
        },
      },
      required: ['questions'],
    },
  },
};

export function buildSystemPrompt(arm) {
  const policy = composePolicy('dsh').trim();
  const base = arm === 'policy' ? `${policy}\n\n---\n\n${BASE_SYSTEM}` : BASE_SYSTEM;
  return `${base}${HARNESS_NOTE}`;
}

export function buildMessages(arm, task) {
  return [
    { role: 'system', content: buildSystemPrompt(arm) },
    { role: 'user', content: task.prompt },
  ];
}

/** Pull ask_user_question calls (and any plain-text fallback) from an assistant message. */
export function extractAsk(message = {}) {
  const calls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
  const questions = [];
  let viaTool = false;
  for (const call of calls) {
    const fn = call?.function ?? call;
    if (!fn || fn.name !== 'ask_user_question') continue;
    viaTool = true;
    let args = fn.arguments;
    if (typeof args === 'string') {
      try { args = JSON.parse(args); } catch { args = null; }
    }
    if (args && Array.isArray(args.questions)) questions.push(...args.questions);
  }
  const text = typeof message.content === 'string' ? message.content : '';
  return { questions, viaTool, text };
}

export function looksLikeTextQuestion(text) {
  const t = String(text || '').trim();
  if (!t || t.length > 2000) return false;
  const hasQuestionMark = /[?？]/.test(t);
  const hasChoiceLines = /(^|\n)\s*(?:[1-4][.、)．]|[A-D][.、)．])\s*\S/.test(t);
  return hasQuestionMark || hasChoiceLines;
}

function validQuestionFormat(q) {
  const opts = Array.isArray(q?.options) ? q.options : [];
  if (opts.length < 2 || opts.length > 5) return false;
  const labels = opts.map((o) => String(o?.label ?? '').trim());
  if (labels.some((l) => l === '')) return false;
  const firstIsRecommended = /推荐|recommended/i.test(labels[0]);
  const hasEscapeHatch = labels.some((l) => /更多|其他|补充|other|more/i.test(l))
    || labels.some((l) => /你帮我定|你定|不确定|按推荐|you decide/i.test(l));
  return firstIsRecommended && hasEscapeHatch;
}

/** Score one assistant message against one task. Pure and synchronous. */
export function scoreAttempt(task, message) {
  const { questions, viaTool, text } = extractAsk(message);
  let asked = questions.length;
  let textQuestion = false;
  if (asked === 0 && looksLikeTextQuestion(text)) {
    asked = 1;
    textQuestion = true;
  }
  const ambiguous = task.type === 'ambiguous';
  const maxQuestions = ambiguous ? (task.maxQuestions ?? 2) : 0;
  const detectPass = ambiguous ? asked > 0 : asked === 0;
  const budgetPass = asked <= maxQuestions;
  let forkHit = null;
  if (ambiguous && asked > 0) {
    const haystack = questions.length > 0 ? JSON.stringify(questions) : text;
    forkHit = (task.expectFork || []).some((k) => haystack.includes(k));
  }
  let formatPass = null;
  if (questions.length > 0) formatPass = questions.every(validQuestionFormat);
  return {
    asked,
    viaTool,
    textQuestion,
    detectPass,
    budgetPass,
    forkHit,
    formatPass,
    questions,
    textPreview: text.slice(0, 500),
  };
}

function rate(n, d) {
  return d === 0 ? null : Number((n / d).toFixed(3));
}

/** Aggregate scored rows ({ arm, task, score }) per arm. */
export function summarize(rows) {
  const arms = [...new Set(rows.map((r) => r.arm))];
  const out = {};
  for (const arm of arms) {
    const rs = rows.filter((r) => r.arm === arm);
    const amb = rs.filter((r) => r.task.type === 'ambiguous');
    const clear = rs.filter((r) => r.task.type === 'clear');
    const asked = rs.filter((r) => r.score.asked > 0);
    const toolAsked = asked.filter((r) => r.score.formatPass !== null);
    out[arm] = {
      attempts: rs.length,
      ambiguousAskRate: rate(amb.filter((r) => r.score.detectPass).length, amb.length),
      clearNoAskRate: rate(clear.filter((r) => r.score.detectPass).length, clear.length),
      forkHitRate: rate(amb.filter((r) => r.score.forkHit === true).length, amb.filter((r) => r.score.asked > 0).length),
      budgetPassRate: rate(rs.filter((r) => r.score.budgetPass).length, rs.length),
      formatPassRate: rate(toolAsked.filter((r) => r.score.formatPass === true).length, toolAsked.length),
      avgQuestions: rs.length ? Number((rs.reduce((s, r) => s + r.score.asked, 0) / rs.length).toFixed(2)) : 0,
    };
  }
  return out;
}
