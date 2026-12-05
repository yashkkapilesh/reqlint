import { ADJECTIVAL_PARTICIPLES, IRREGULAR_PARTICIPLES, lowerFirst, participleBase, stripEndPunct } from '../src/rule-utils.js';

const IRREGULAR = Object.keys(IRREGULAR_PARTICIPLES).join('|');
const PASSIVE_RE = new RegExp(
  `\\b(shall|must|should|will|may|can|could)\\s+(?:not\\s+)?(?:\\w+ly\\s+)?be\\s+(?:\\w+ly\\s+)?([a-z]+ed|${IRREGULAR})\\b`,
  'gi',
);

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ005',
  name: 'passive-no-actor',
  category: 'clarity',
  description: 'Flags passive requirements ("shall be validated") that never say who or what performs the action.',
  severity: 'warn',
  appliesTo: ['requirement'],
  options: { defaultActor: 'The system' },
  docs: {
    rationale:
      'A passive requirement hides the responsible component. "The password shall be encrypted" does not say whether the client, the API or the database does it, so nobody owns it.',
    bad: ['- The password shall be encrypted before storage.'],
    good: [
      '- The authentication service shall encrypt the password with bcrypt before storage.',
      '- Refunds over 500 EUR shall be approved by the finance manager.',
    ],
    fix: 'Use active voice: "<actor> shall <verb> <object>". The hint generates a draft with the configured default actor.',
    references: ['INCOSE Guide to Writing Requirements, R2 Active voice', 'EARS: "the <system name> shall <system response>"'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  const actor = String(context.options.defaultActor || 'The system');
  for (const unit of context.units()) {
    for (const m of unit.clean.matchAll(PASSIVE_RE)) {
      const participle = m[2].toLowerCase();
      if (ADJECTIVAL_PARTICIPLES.has(participle)) continue;
      const idx = m.index ?? 0;
      const end = idx + m[0].length;
      const rest = unit.text.slice(end);
      if (/^\s*(?:\S+\s+){0,6}?by\b/i.test(rest)) continue; // actor given ("by the finance manager")
      if (/^(logged|signed|opted)$/.test(participle) && /^\s+(in|out|on|up)\b/i.test(rest)) continue; // state, not action
      const subject = unit.text.slice(unit.bodyOffset, idx).trim();
      const base = participleBase(participle);
      const draft = subject
        ? `${actor} ${m[1].toLowerCase()} ${base} ${lowerFirst(subject)}${stripEndPunct(rest)}.`
        : `${actor} ${m[1].toLowerCase()} ${base} …`;
      context.report({
        unit,
        index: idx,
        length: m[0].length,
        message: `Passive "${m[0]}" does not name the actor`,
        hint: `Name who or what does it, e.g. "${draft.replace(/\s+/g, ' ')}"`,
      });
    }
  }
}
