/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ004',
  name: 'unmeasurable-performance',
  category: 'verifiability',
  description: 'Flags performance words (fast, quickly, real-time, responsive) used without any number.',
  severity: 'error',
  docs: {
    rationale:
      'Performance requirements are the ones most often argued about at acceptance time. Without a number, load profile and percentile, "fast" cannot pass or fail.',
    bad: ['- Search results shall load fast.'],
    good: ['- The system shall return search results within 2 seconds at the 95th percentile for 500 concurrent users.'],
    fix: 'State the bound (time, throughput or availability), the percentile and the load it applies to.',
    references: ['INCOSE Guide to Writing Requirements, R34 Measurable performance', 'ISO/IEC 25010 performance efficiency'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    if (/\d/.test(unit.clean)) continue; // some measurement is present
    for (const hit of context.findTerms(unit, 'performance')) {
      context.report({
        unit,
        index: hit.index,
        length: hit.length,
        message: `"${hit.match}" has no measurable bound`,
        hint: `Replace "${hit.match}": ${hit.hint}.`,
      });
    }
  }
}
