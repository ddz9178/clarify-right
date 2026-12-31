import { readFileSync } from 'node:fs';

export const name = 'clarify-right';
export const inject = ['systemPrompt'];

/**
 * Registers the ClarifyRight policy as an always-on system-prompt section.
 * The policy text is read when the plugin applies, so regenerating policy.md
 * and re-enabling the plugin picks up the new wording without reinstalling.
 * The section is unregistered automatically when the plugin unloads.
 */
export function apply(ctx) {
  ctx.effect(() => {
    const policy = readFileSync(new URL('./policy.md', import.meta.url), 'utf8').trim();
    return ctx.systemPrompt.section({
      name: 'clarify-right:policy',
      order: 200,
      text: policy,
      interpolate: false,
    });
  });
}
