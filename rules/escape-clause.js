import { deletionSpan } from '../src/rule-utils.js';

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ008',
  name: 'escape-clause',
  category: 'verifiability',
  description: 'Flags escape clauses (if possible, as appropriate, where feasible, best effort) that make a requirement optional.',
  severity: 'error',
  docs: {
    rationale:
      'An escape clause lets the supplier decide whether the requirement applies. "Shall encrypt backups if possible" can always be met by deciding it was not possible.',
    bad: ['- The system shall encrypt backups if possible.'],
    good: ['- The system shall encrypt backups with AES-256.'],
    fix: 'Delete the clause and state the requirement unconditionally, or replace it with the exact condition.',
    references: ['INCOSE Guide to Writing Requirements, R8 Escape clauses'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    for (const hit of context.findTerms(unit, 'escape')) {
      const deletable = /possible|feasible|practical|appropriate|necessary|needed|required|applicable|permits|allows/.test(hit.term);
      context.report({
        unit,
        index: hit.index,
        length: hit.length,
        message: `Escape clause "${hit.match}" makes the requirement optional`,
        hint: `"${hit.match}": ${hit.hint}.`,
        fix: deletable ? { ...deletionSpan(unit.text, hit.index, hit.length), text: '' } : undefined,
      });
    }
  }
}
