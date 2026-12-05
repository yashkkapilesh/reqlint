/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ016',
  name: 'optionality-mixing',
  category: 'clarity',
  description: 'Flags weak modals (should, may, could, might) in normative requirements, especially when mixed with shall/must.',
  severity: 'warn',
  appliesTo: ['requirement'],
  options: { weak: ['should', 'may', 'could', 'might', 'ought to'], flagAllWeak: false },
  strictOptions: { flagAllWeak: true },
  docs: {
    rationale:
      'RFC 2119 and ISO 29148 give "shall"/"must" and "should"/"may" distinct meanings. Mixing them in one spec without a convention makes it unclear which requirements are mandatory.',
    bad: ['## Requirements\n\n- The system shall export invoices.\n- The system should email a copy of each invoice to the billing contact.'],
    good: ['## Requirements\n\n- The system shall export invoices.\n- The system shall email a copy of each invoice to the billing contact.'],
    fix: 'Use "shall" for mandatory behaviour. Move optional ideas to a separate "Nice to have" or "Guidance" section.',
    references: ['RFC 2119 / RFC 8174', 'ISO/IEC/IEEE 29148:2018 §5.2.4'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  const weak = /** @type {string[]} */ (context.options.weak || meta.options?.weak || []);
  if (!weak.length) return;
  const weakRe = new RegExp(`\\b(${weak.map((w) => w.replace(/\s+/g, '\\s+')).join('|')})\\b`, 'gi');
  const units = context.units();
  let shallCount = 0;
  let mustCount = 0;
  for (const u of units) {
    shallCount += (u.clean.match(/\bshall\b/gi) || []).length;
    mustCount += (u.clean.match(/\bmust\b/gi) || []).length;
  }
  const preferred = mustCount > shallCount ? 'must' : 'shall';
  const docStrong = shallCount + mustCount > 0;
  for (const unit of units) {
    const unitStrong = /\b(shall|must)\b/i.test(unit.clean);
    for (const m of unit.clean.matchAll(weakRe)) {
      const idx = m.index ?? 0;
      let message;
      if (unitStrong) message = `Mixes mandatory and optional keywords ("${m[0]}" with shall/must) in one requirement`;
      else if (docStrong) message = `"${m[0]}" in a spec that uses "${preferred}": is this requirement mandatory?`;
      else if (context.options.flagAllWeak) message = `Weak modal "${m[0]}" leaves the obligation unclear`;
      else continue;
      context.report({
        unit,
        index: idx,
        length: m[0].length,
        message,
        hint: `Use "${preferred}" if it is mandatory; otherwise move it to a "Nice to have" section.`,
        fix: { index: idx, length: m[0].length, text: preferred },
      });
      break;
    }
  }
}
