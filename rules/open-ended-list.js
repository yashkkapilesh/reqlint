import { deletionSpan } from '../src/rule-utils.js';

const DELETABLE = new Set(['etc', 'et cetera', 'and so on', 'and so forth', 'and the like', 'among others', 'and others', 'and more']);

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ015',
  name: 'open-ended-list',
  category: 'completeness',
  description: 'Flags open-ended lists (etc., and so on, such as, including but not limited to).',
  severity: 'warn',
  appliesTo: ['requirement', 'criterion'],
  docs: {
    rationale: 'An open-ended list cannot be implemented or tested completely: the reader has to guess what "etc." includes.',
    bad: ['- The export shall support CSV, PDF, etc.'],
    good: ['- The export shall support exactly these formats: CSV, PDF and XLSX.'],
    fix: 'List every item, or define the set by a rule ("any format registered in the format catalogue, see FMT-1").',
    references: ['INCOSE Guide to Writing Requirements, R35 Open-ended clauses'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    for (const hit of context.findTerms(unit, 'openEnded')) {
      if (hit.term === 'and more' && /^\s*[A-Za-z]/.test(unit.clean.slice(hit.index + hit.length))) continue; // "and more relevant"
      let length = hit.length;
      if (hit.term === 'etc' && unit.text[hit.index + length] === '.') {
        const next = unit.text.slice(hit.index + length + 1).trimStart();
        if (next && /^[a-z]/.test(next)) length += 1;
      }
      context.report({
        unit,
        index: hit.index,
        length: hit.length,
        message: `Open-ended list "${hit.match}" leaves the scope undefined`,
        hint: `"${hit.match}": ${hit.hint}.`,
        fix: DELETABLE.has(hit.term) ? { ...deletionSpan(unit.text, hit.index, length), text: '' } : undefined,
      });
    }
  }
}
