/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ009',
  name: 'universal-quantifier',
  category: 'verifiability',
  description: 'Flags universal quantifiers (all, always, never, every, any, 100%) that are impossible to verify exhaustively.',
  severity: 'warn',
  appliesTo: ['requirement', 'criterion', 'story'],
  docs: {
    rationale:
      '"Always" and "all" claim something about every possible case, which no finite test can show. Bound the set and the time window instead.',
    bad: ['- The system shall always respond to all requests.'],
    good: ['- The system shall respond to 99.9% of API requests within 300 ms, measured monthly.'],
    fix: 'Bound the set ("all invoices in the current period") or replace absolutes with a measurable target.',
    references: ['INCOSE Guide to Writing Requirements, R32 Universal qualification'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    for (const hit of context.findTerms(unit, 'quantifiers')) {
      const before = unit.clean.slice(Math.max(0, hit.index - 4), hit.index).toLowerCase();
      const after = unit.clean.slice(hit.index + hit.length, hit.index + hit.length + 20).toLowerCase();
      if (hit.term === 'any' && /\bif\s+$/.test(before)) continue;
      if (hit.term === 'all' && /^\s+of the following\b/.test(after)) continue;
      if (hit.term === 'every' && /^\s+\d/.test(after)) continue; // a frequency ("every 30 seconds")
      context.report({
        unit,
        index: hit.index,
        length: hit.length,
        message: `Universal quantifier "${hit.match}" cannot be verified exhaustively`,
        hint: `"${hit.match}": ${hit.hint}.`,
      });
    }
  }
}
