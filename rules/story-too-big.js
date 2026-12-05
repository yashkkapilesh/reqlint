import { wordCount } from '../src/text.js';

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ020',
  name: 'story-too-big',
  category: 'stories',
  description: 'INVEST "small" heuristics: too many acceptance criteria or scenarios, too many "and"s in the goal, or a very long story.',
  severity: 'warn',
  options: { maxCriteria: 8, maxScenarios: 6, maxConjunctions: 1, maxWords: 50 },
  strictOptions: { maxCriteria: 6, maxScenarios: 4, maxWords: 40 },
  docs: {
    rationale:
      'Big stories hide risk and do not fit in a sprint. Many acceptance criteria or several "and"s in the goal usually mean several stories in one.',
    bad: [
      'As a buyer, I want to search, filter and sort products and save my searches, so that I can find items.\n\nAcceptance criteria:\n- Search returns matching products.',
    ],
    good: ['As a buyer, I want to filter products by price, so that I only see items I can afford.\n\nAcceptance criteria:\n- Products outside the chosen price range are hidden.'],
    fix: 'Split by workflow step, business rule, data variation, or happy/unhappy path (SPIDR, Lawrence patterns).',
    references: ['Bill Wake, INVEST in Good Stories (2003)', 'Mike Cohn, SPIDR story splitting'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  const o = context.options;
  for (const story of context.document.stories) {
    const reasons = [];
    if (story.criteria.length > o.maxCriteria) reasons.push(`${story.criteria.length} acceptance criteria (max ${o.maxCriteria})`);
    const scenarios = story.scenarios.filter((s) => !s.background).length;
    if (scenarios > o.maxScenarios) reasons.push(`${scenarios} scenarios (max ${o.maxScenarios})`);
    if (story.statement) {
      const body = story.statement.text;
      const want = body.match(/\bI\s+(?:want|need|would like)\b(.*?)(?:\bso\s+that\b|$)/is);
      if (want) {
        const conj = (want[1].match(/\b(and|or)\b/gi) || []).length;
        if (conj > o.maxConjunctions) reasons.push(`${conj} "and/or" in the goal (max ${o.maxConjunctions})`);
      }
      const n = wordCount(body);
      if (n > o.maxWords) reasons.push(`${n} words (max ${o.maxWords})`);
    }
    if (!reasons.length) continue;
    const message = `Story looks too big: ${reasons.join('; ')}`;
    const hint = 'Split by workflow step, business rule, data variation or happy/unhappy path, one goal per story.';
    if (story.statement) context.report({ unit: story.statement, index: 0, length: 0, message, hint });
    else context.report({ line: story.line, column: story.column, message, hint });
  }
}
