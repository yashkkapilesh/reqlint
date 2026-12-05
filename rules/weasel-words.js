import { deletionSpan } from '../src/rule-utils.js';

const DELETABLE = new Set([
  'ideally', 'basically', 'essentially', 'virtually', 'practically', 'hopefully', 'quite', 'fairly', 'rather', 'somewhat',
  'generally', 'usually', 'normally', 'typically', 'in general',
]);

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ002',
  name: 'weasel-words',
  category: 'ambiguity',
  description: 'Flags weasel words (usually, generally, ideally, typically) that make a requirement optional or vague.',
  severity: 'warn',
  docs: {
    rationale:
      'A weasel word leaves room for "it usually works" to count as passing. It also hides the exceptions the team needs to design for.',
    bad: ['- The system shall usually generate the report within 5 minutes.'],
    good: ['- The system shall generate the report within 5 minutes of the request.'],
    fix: 'Delete the word. If there really are exceptions, list them as separate requirements.',
    references: ['INCOSE Guide to Writing Requirements, R7 Vague terms'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    for (const hit of context.findTerms(unit, 'weasel')) {
      const fix = DELETABLE.has(hit.term) ? { ...deletionSpan(unit.text, hit.index, hit.length), text: '' } : undefined;
      context.report({
        unit,
        index: hit.index,
        length: hit.length,
        message: `Weasel word "${hit.match}" weakens the requirement`,
        hint: `"${hit.match}": ${hit.hint}.`,
        fix,
      });
    }
  }
}
