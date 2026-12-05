import { splitSentences, wordCount } from '../src/text.js';

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ017',
  name: 'long-sentence',
  category: 'clarity',
  description: 'Flags sentences longer than a word limit (default 35, strict 25).',
  severity: 'warn',
  appliesTo: ['requirement', 'criterion', 'story'],
  options: { maxWords: 35 },
  strictOptions: { maxWords: 25 },
  docs: {
    rationale: 'Long sentences usually hide several requirements, conditions and rationale in one place. They are hard to review and harder to test.',
    bad: [
      '- The system shall allow the account administrator to configure the retention period for archived customer invoices, which defaults to seven years for regulatory reasons in most jurisdictions where the company currently operates or plans to operate in the next two financial years.',
    ],
    good: ['- The system shall allow the account administrator to set the invoice retention period in whole years.'],
    fix: 'Split into one requirement per sentence and move rationale into a separate "Rationale:" note.',
    references: ['INCOSE Guide to Writing Requirements, R19 Concise', 'Plain language guidelines'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  const max = Number(context.options.maxWords) || 35;
  for (const unit of context.units()) {
    for (const sp of splitSentences(unit.text)) {
      const n = wordCount(unit.text.slice(sp.start, sp.end));
      if (n <= max) continue;
      context.report({
        unit,
        index: sp.start,
        length: sp.end - sp.start,
        message: `Sentence has ${n} words (max ${max})`,
        hint: 'Split it into shorter requirements and move background or rationale to a separate note.',
      });
    }
  }
}
