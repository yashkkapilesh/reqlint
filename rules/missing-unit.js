const NUMBER_RE =
  /\b(within|under|below|above|over|less than|more than|fewer than|greater than|at least|at most|no more than|no less than|no later than|up to|maximum of|minimum of|maximum|minimum|max|min|exceed|exceeds|exceeding|after|every)\s+(\d+(?:[.,]\d+)*)(?![:\d])/gi;
const UNIT_RE = /^\s*-?\s*([A-Za-z%°µ]+)/;
const STOP = new Set([
  'and', 'or', 'the', 'a', 'an', 'of', 'for', 'to', 'when', 'if', 'while', 'after', 'before', 'then', 'under', 'at', 'on', 'in',
  'with', 'is', 'are', 'shall', 'must', 'should', 'will', 'unless', 'until',
]);

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ013',
  name: 'missing-unit',
  category: 'verifiability',
  description: 'Flags numeric limits ("within 2", "up to 500") that have no unit of measure.',
  severity: 'warn',
  appliesTo: ['requirement', 'criterion', 'step'],
  docs: {
    rationale: '"Within 2" could be seconds, minutes or business days. A number without a unit is a defect waiting for acceptance testing.',
    bad: ['- The API shall respond within 2.'],
    good: ['- The API shall respond within 2 seconds.'],
    fix: 'Add the unit: ms, seconds, MB, requests per second, attempts, business days.',
    references: ['INCOSE Guide to Writing Requirements, R6 Units'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    for (const m of unit.clean.matchAll(NUMBER_RE)) {
      const idx = m.index ?? 0;
      const numStart = idx + m[0].length - m[2].length;
      const before = unit.clean.slice(Math.max(0, numStart - 1), numStart);
      if (/[$€£]/.test(before)) continue;
      const rest = unit.clean.slice(idx + m[0].length);
      const u = rest.match(UNIT_RE);
      if (u && !STOP.has(u[1].toLowerCase())) continue;
      context.report({
        unit,
        index: numStart,
        length: m[2].length,
        message: `Number "${m[2]}" after "${m[1]}" has no unit`,
        hint: `Add a unit, e.g. "${m[1]} ${m[2]} seconds", "${m[2]} MB", "${m[2]} attempts".`,
      });
    }
  }
}
