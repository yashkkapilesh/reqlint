/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ003',
  name: 'subjective-terms',
  category: 'ambiguity',
  description: 'Flags subjective quality words (user-friendly, intuitive, easy, seamless) that need an observable criterion.',
  severity: 'warn',
  docs: {
    rationale:
      '"User-friendly" is an opinion, not a requirement. Usability can be specified with task completion rates, time on task, error rates or SUS scores.',
    bad: ['- The checkout page shall be user-friendly and intuitive.'],
    good: ['- A first-time shopper shall complete checkout in under 3 minutes without assistance in moderated usability testing.'],
    fix: 'Replace the adjective with an observable usability target.',
    references: ['INCOSE Guide to Writing Requirements, R7 Vague terms', 'ISO 9241-11 usability measures'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    for (const hit of context.findTerms(unit, 'subjective')) {
      const before = unit.clean.slice(Math.max(0, hit.index - 3), hit.index);
      if (/^[A-Z]/.test(hit.match) && hit.index > unit.bodyOffset && !/[.!?:]\s*$/.test(before)) continue; // proper noun
      context.report({
        unit,
        index: hit.index,
        length: hit.length,
        message: `Subjective term "${hit.match}" cannot be tested`,
        hint: `Replace "${hit.match}": ${hit.hint}.`,
      });
    }
  }
}
