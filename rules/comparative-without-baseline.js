const COMPARATIVE_RE =
  /\b(faster|slower|quicker|better|worse|easier|harder|simpler|cheaper|smaller|larger|bigger|higher|lower|greater|fewer|improved|enhanced|increased|reduced|superior|minimi[sz]e[sd]?|maximi[sz]e[sd]?|optimi[sz]e[sd]?|more (?:efficient|reliable|secure|robust|responsive|intuitive|scalable|stable|accurate|usable|performant|consistent|flexible|maintainable|user-friendly)|less (?:complex|error-prone|cluttered|confusing))\b/gi;
const BASELINE_RE = /\bthan\b|\bcompared (?:to|with)\b|\brelative to\b|\bfrom\s+[\d$€£]|\bby\s+(?:at least\s+)?\d|\bbaseline\b/i;

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ012',
  name: 'comparative-without-baseline',
  category: 'verifiability',
  description: 'Flags comparatives and optimisation goals (faster, better, improved, minimise) with no baseline or target.',
  severity: 'warn',
  docs: {
    rationale:
      '"Faster" than what, and by how much? Without a baseline and a target, a 1 ms improvement passes and so does nothing at all.',
    bad: ['- The new checkout shall be faster.'],
    good: ['- The new checkout shall be faster than the current checkout by at least 30% at the 95th percentile.'],
    fix: 'Name the baseline ("than release 3.1") and the target delta or absolute value.',
    references: ['INCOSE Guide to Writing Requirements, R33 Comparatives and superlatives'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    if (BASELINE_RE.test(unit.clean)) continue;
    for (const m of unit.clean.matchAll(COMPARATIVE_RE)) {
      const idx = m.index ?? 0;
      const before = unit.clean.slice(Math.max(0, idx - 4), idx).toLowerCase();
      const after = unit.clean.slice(idx + m[0].length, idx + m[0].length + 6).toLowerCase();
      if (/\bor\s+$/.test(before)) continue; // "version 2 or higher"
      if (/^\s*-?case/.test(after)) continue; // "lower case"
      const optimise = /^(minimi|maximi|optimi)/i.test(m[0]);
      context.report({
        unit,
        index: idx,
        length: m[0].length,
        message: optimise ? `Optimisation goal "${m[0]}" has no target value` : `Comparative "${m[0]}" has no baseline`,
        hint: optimise
          ? `Replace "${m[0]}" with a target, e.g. "no more than 3 clicks", "under 200 ms".`
          : `Add the baseline and target, e.g. "${m[0]} than release 3.1 by at least 30%".`,
      });
    }
  }
}
