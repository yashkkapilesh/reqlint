const MODALS_RE = /\b(shall|must|should)\b/gi;

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ007',
  name: 'multiple-shall',
  category: 'singularity',
  description: 'Flags a single requirement that contains more than one shall/must/should.',
  severity: 'error',
  appliesTo: ['requirement'],
  docs: {
    rationale:
      'Each "shall" is a separate obligation that needs its own ID, test and status. Two in one statement means two requirements share one identity.',
    bad: ['- The system shall send a receipt and shall update the order status.'],
    good: ['- The system shall send a receipt when the payment succeeds.'],
    fix: 'Split at the second modal verb and give the new requirement its own ID.',
    references: ['INCOSE Guide to Writing Requirements, R18 Singular', 'NASA SE Handbook appendix C'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    const hits = [...unit.clean.matchAll(MODALS_RE)];
    if (hits.length < 2) continue;
    const second = hits[1];
    const words = hits.map((h) => `"${h[0].toLowerCase()}"`).join(', ');
    context.report({
      unit,
      index: second.index ?? 0,
      length: second[0].length,
      message: `${hits.length} modal verbs (${words}) in one requirement`,
      hint: 'Split into separate requirements, one obligation each, and give each its own ID.',
    });
  }
}
