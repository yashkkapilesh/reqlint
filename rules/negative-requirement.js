const NEG_RE = /\b(?:shall|must|should|will|may)\s+not\b|\b(?:cannot|can not|can't|won't|shan't|mustn't|shouldn't)\b|\b(?:shall|must)\s+never\b/gi;

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ010',
  name: 'negative-requirement',
  category: 'verifiability',
  description: 'Flags negative requirements ("shall not", "cannot") that describe what the system must not do.',
  severity: 'warn',
  appliesTo: ['requirement', 'criterion'],
  docs: {
    rationale:
      'A negative requirement describes an unbounded set of behaviours that must never happen, which cannot be fully tested. Stating the positive behaviour gives testers something to check.',
    bad: ['- The system shall not allow duplicate usernames.'],
    good: ['- The system shall reject a registration whose username matches an existing username.'],
    fix: 'Say what the system shall do instead (reject, block, display an error). Keep "shall not" only for safety constraints, and disable the rule inline there.',
    references: ['INCOSE Guide to Writing Requirements, R16 Avoid using "not"'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    for (const m of unit.clean.matchAll(NEG_RE)) {
      context.report({
        unit,
        index: m.index ?? 0,
        length: m[0].length,
        message: `Negative requirement "${m[0]}" is hard to verify`,
        hint: 'State the positive behaviour, e.g. "shall reject …", "shall display an error when …", "shall lock … after …".',
      });
      break;
    }
  }
}
