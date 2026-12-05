const PATTERNS = [
  /\b(?:TBD|TBC|TBA|TODO|FIXME|XXX)\b/g,
  /\?{2,}/g,
  /\bto be (?:determined|confirmed|decided|defined|agreed|announced|clarified|added)\b/gi,
  /\[(?:insert|placeholder|tbd|todo)[^\]]*\]/gi,
  /<(?:insert|placeholder)[^>]*>/gi,
];

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ014',
  name: 'tbd-placeholder',
  category: 'completeness',
  description: 'Flags placeholders (TBD, TBC, TODO, ???, "to be confirmed", [insert …]) anywhere in the document.',
  severity: 'error',
  docs: {
    rationale:
      'A placeholder is an open decision. Leaving it in a signed-off spec means the decision will be made by whoever implements it, usually without telling anyone.',
    bad: ['- The maximum upload size shall be TBD.'],
    good: ['- The maximum upload size shall be 25 MB.'],
    fix: 'Resolve the value, or move the item to an "Open questions" log with an owner and due date and disable the rule for that section.',
    references: ['INCOSE Guide to Writing Requirements, R26 Avoid TBD/TBR', 'ISO/IEC/IEEE 29148 "complete"'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const { line, text } of context.document.prose) {
    for (const re of PATTERNS) {
      for (const m of text.matchAll(re)) {
        const column = (m.index ?? 0) + 1;
        context.report({
          line,
          column,
          endLine: line,
          endColumn: column + m[0].length,
          message: `Placeholder "${m[0]}" marks an unresolved decision`,
          hint: 'Resolve the value now, or track it in an open-questions log with an owner and a due date.',
        });
      }
    }
  }
}
