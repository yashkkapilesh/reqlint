// Example custom rule. Load it with: reqlint --rulesdir examples/custom-rules docs/
// A rule module exports `meta` (with docs examples) and `check(context)`.

/** @type {import('reqlint/src/registry.js').RuleMeta} */
export const meta = {
  id: 'ACME001',
  name: 'no-internal-jargon',
  category: 'clarity',
  description: 'Flags internal code names that external readers will not understand.',
  severity: 'warn',
  options: { terms: ['Project Falcon', 'the Hub', 'legacy box'] },
  docs: {
    rationale: 'Specs are read by vendors, auditors and new joiners who do not know internal code names.',
    bad: ['- The system shall sync orders to the Hub.'],
    good: ['- The system shall sync orders to the order management system (OMS).'],
    fix: 'Replace the code name with the system name used in the glossary.',
  },
};

/** @param {import('reqlint/src/engine.js').RuleContext} context */
export function check(context) {
  const terms = /** @type {string[]} */ (context.options.terms || []);
  for (const unit of context.units()) {
    for (const term of terms) {
      const idx = unit.text.toLowerCase().indexOf(term.toLowerCase());
      if (idx === -1) continue;
      context.report({
        unit,
        index: idx,
        length: term.length,
        message: `Internal code name "${unit.text.slice(idx, idx + term.length)}"`,
        hint: 'Use the system name from the glossary.',
      });
    }
  }
}
