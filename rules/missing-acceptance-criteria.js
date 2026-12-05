/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ018',
  name: 'missing-acceptance-criteria',
  category: 'stories',
  description: 'Flags user stories that have no acceptance criteria or Given/When/Then scenarios.',
  severity: 'error',
  docs: {
    rationale:
      'A story without acceptance criteria has no definition of done. Developers, testers and the product owner will each assume a different one.',
    bad: ['As a shopper, I want to save my cart, so that I can finish checkout later.'],
    good: [
      'As a shopper, I want to save my cart, so that I can finish checkout later.\n\nAcceptance criteria:\n- A signed-in shopper who signs out and back in sees the same cart items.\n- A saved cart expires after 30 days.',
    ],
    fix: 'Add an "Acceptance criteria:" list or Given/When/Then scenarios directly under the story.',
    references: ['Scrum Guide: Definition of Done', 'Cohn, User Stories Applied (2004)'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const story of context.document.stories) {
    if (story.criteria.length || story.scenarios.some((s) => s.steps.length)) continue;
    const label = story.id ? `Story ${story.id}` : 'User story';
    const hint = 'Add "Acceptance criteria:" with 2-6 testable bullets, or Given/When/Then scenarios.';
    if (story.statement) {
      context.report({ unit: story.statement, index: 0, length: 0, message: `${label} has no acceptance criteria`, hint });
    } else {
      context.report({ line: story.line, column: story.column, message: `${label} has no acceptance criteria`, hint });
    }
  }
}
