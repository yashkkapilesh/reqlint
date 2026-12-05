/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ001',
  name: 'vague-adjective',
  category: 'ambiguity',
  description: 'Flags vague adjectives and adverbs (robust, adequate, scalable, several) that cannot be verified.',
  severity: 'warn',
  docs: {
    rationale:
      'Words like "robust", "adequate" or "scalable" mean different things to every reader, so nobody can write a test for them. INCOSE GtWR rule R7 (vague terms) asks for concrete, measurable wording.',
    bad: ['- The platform shall be robust and scalable.'],
    good: ['- The platform shall continue to serve read requests when one of three database nodes fails.'],
    fix: 'Replace the word with the concrete condition or number it stands for. The hint for each word suggests a pattern.',
    references: ['INCOSE Guide to Writing Requirements, R7 Vague terms', 'ISO/IEC/IEEE 29148:2018 §5.2.7'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    for (const hit of context.findTerms(unit, 'vague')) {
      const before = unit.clean.slice(Math.max(0, hit.index - 6), hit.index).toLowerCase();
      if (hit.term === 'appropriate' && /\b(as|where|if)\s+$/.test(before)) continue; // escape-clause covers it
      if (/^[A-Z]/.test(hit.match) && hit.index > unit.bodyOffset && !/[.!?:]\s*$/.test(before)) continue; // proper noun ("3-D Secure")
      context.report({
        unit,
        index: hit.index,
        length: hit.length,
        message: `Vague term "${hit.match}" is not verifiable`,
        hint: `Replace "${hit.match}": ${hit.hint}.`,
      });
    }
  }
}
