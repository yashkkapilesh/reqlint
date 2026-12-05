import { ACTION_VERBS, stripEndPunct } from '../src/rule-utils.js';

const MODAL_RE = /\b(shall|must|should|will|may)\b/i;
const FOLLOW = '(?=\\s+(?:the|a|an|all|any|each|every|their|its|his|her|them|it|this|that|these|those|new|existing|to|in|on|for|with|out|up|[A-Z]|\\d))';
const CONJ_RE = new RegExp(`\\b(and|or|as well as|and then|and also|then)\\s+(?:also\\s+|then\\s+)?(\\w+)${FOLLOW}`, 'gi');

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ006',
  name: 'compound-requirement',
  category: 'singularity',
  description: 'Flags requirements where "and"/"or" joins two separate behaviours, and the ambiguous "and/or".',
  severity: 'warn',
  appliesTo: ['requirement'],
  docs: {
    rationale:
      'A requirement that bundles two behaviours cannot be traced, tested or descoped independently: if one half passes and the other fails, what is the status?',
    bad: ['- The system shall validate the card number and charge the customer.'],
    good: ['- The system shall validate the card number before the payment is submitted.', '- The system shall accept Visa and Mastercard cards.'],
    fix: 'Split the statement into one requirement per behaviour. The hint drafts both halves.',
    references: ['INCOSE Guide to Writing Requirements, R18 Single thought / singular', 'ISO/IEC/IEEE 29148 "singular"'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    const text = unit.clean;
    const andOr = text.search(/\band\/or\b/i);
    if (andOr !== -1) {
      context.report({
        unit,
        index: andOr,
        length: 6,
        message: '"and/or" is ambiguous',
        hint: 'Say "A, B, or both" explicitly, or split into separate requirements.',
      });
    }
    const modal = MODAL_RE.exec(text);
    const startAt = modal ? (modal.index ?? 0) + modal[0].length : unit.bodyOffset;
    const tail = text.slice(startAt);
    for (const m of tail.matchAll(CONJ_RE)) {
      const verb = m[2].toLowerCase();
      if (!ACTION_VERBS.has(verb)) continue;
      const idx = startAt + (m.index ?? 0);
      if (m[1].toLowerCase() === 'then' && !/,\s*$/.test(text.slice(0, idx))) continue;
      const subject = modal ? unit.text.slice(unit.bodyOffset, startAt).trim() : '';
      const first = stripEndPunct(unit.text.slice(startAt, idx)).trim();
      const second = stripEndPunct(unit.text.slice(idx + m[0].length - m[2].length)).trim();
      const hint = subject
        ? `Split into two requirements: "${subject} ${first}." and "${subject} ${second}."`
        : 'Split into one requirement per behaviour.';
      context.report({
        unit,
        index: idx,
        length: m[0].length,
        message: `Compound requirement: "${m[1]} ${m[2]}" joins a second behaviour`,
        hint: hint.replace(/\s+/g, ' '),
      });
      break;
    }
  }
}
