// Aggregate statistics across lint results (used by markdown/html/svg/badge outputs).

/**
 * @typedef {import('./engine.js').LintResult} LintResult
 * @typedef {{
 *   files: number,
 *   filesWithProblems: number,
 *   errorCount: number,
 *   warningCount: number,
 *   requirements: number,
 *   stories: number,
 *   criteria: number,
 *   scenarios: number,
 *   byRule: Array<{ ruleId: string, ruleName: string, errors: number, warnings: number, count: number }>,
 * }} Summary
 */

/**
 * @param {LintResult[]} results
 * @returns {Summary}
 */
export function summarize(results) {
  /** @type {Map<string, { ruleId: string, ruleName: string, errors: number, warnings: number, count: number }>} */
  const rules = new Map();
  const s = {
    files: results.length,
    filesWithProblems: 0,
    errorCount: 0,
    warningCount: 0,
    requirements: 0,
    stories: 0,
    criteria: 0,
    scenarios: 0,
  };
  for (const r of results) {
    s.errorCount += r.errorCount;
    s.warningCount += r.warningCount;
    if (r.messages.length) s.filesWithProblems++;
    s.requirements += r.stats.requirements;
    s.stories += r.stats.stories;
    s.criteria += r.stats.criteria;
    s.scenarios += r.stats.scenarios;
    for (const m of r.messages) {
      const id = m.ruleId || 'fatal';
      const entry = rules.get(id) || { ruleId: id, ruleName: m.ruleName || 'fatal', errors: 0, warnings: 0, count: 0 };
      entry.count++;
      if (m.severity === 2) entry.errors++;
      else entry.warnings++;
      rules.set(id, entry);
    }
  }
  const byRule = [...rules.values()].sort((a, b) => b.count - a.count || a.ruleId.localeCompare(b.ruleId));
  return { ...s, byRule };
}

/**
 * "3 errors, 1 warning"
 * @param {number} errors
 * @param {number} warnings
 */
export function countLabel(errors, warnings) {
  return `${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'}`;
}
