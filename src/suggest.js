// Deterministic rewrite suggestions built from rule fixes.

/**
 * @typedef {import('./engine.js').LintMessage} LintMessage
 * @typedef {{ line: number, before: string, after: string, rules: string[] }} Rewrite
 */

/**
 * Apply all non-overlapping single-line fixes per line and return draft rewrites.
 * Multi-line fixes (e.g. EARS reordering of a wrapped paragraph) are returned as-is.
 * @param {string[]} lines source lines
 * @param {LintMessage[]} messages
 * @returns {Rewrite[]}
 */
export function suggestRewrite(lines, messages) {
  /** @type {Map<number, LintMessage[]>} */
  const byLine = new Map();
  /** @type {Rewrite[]} */
  const multi = [];
  for (const m of messages) {
    if (!m.fix) continue;
    if (m.fix.line !== m.fix.endLine) {
      const before = lines.slice(m.fix.line - 1, m.fix.endLine).join(' ').trim();
      multi.push({ line: m.fix.line, before, after: m.fix.text, rules: [String(m.ruleId)] });
      continue;
    }
    const list = byLine.get(m.fix.line) || [];
    list.push(m);
    byLine.set(m.fix.line, list);
  }
  /** @type {Rewrite[]} */
  const out = [...multi];
  for (const [line, list] of byLine) {
    const original = lines[line - 1] ?? '';
    // Whole-statement fixes win over word-level fixes on the same line.
    const sorted = [...list].sort((a, b) => {
      const la = /** @type {any} */ (a.fix).endColumn - /** @type {any} */ (a.fix).column;
      const lb = /** @type {any} */ (b.fix).endColumn - /** @type {any} */ (b.fix).column;
      return lb - la;
    });
    /** @type {Array<{ s: number, e: number, text: string, rule: string }>} */
    const chosen = [];
    for (const m of sorted) {
      const f = /** @type {import('./engine.js').Fix} */ (m.fix);
      const s = f.column - 1;
      const e = f.endColumn - 1;
      if (chosen.some((c) => s < c.e && e > c.s)) continue;
      chosen.push({ s, e, text: f.text, rule: String(m.ruleId) });
    }
    chosen.sort((a, b) => b.s - a.s);
    let after = original;
    for (const c of chosen) after = after.slice(0, c.s) + c.text + after.slice(c.e);
    after = after.replace(/ {2,}/g, ' ').replace(/\s+([.,;])/g, '$1');
    if (after !== original) out.push({ line, before: original.trim(), after: after.trim(), rules: chosen.map((c) => c.rule).reverse() });
  }
  return out.sort((a, b) => a.line - b.line);
}
