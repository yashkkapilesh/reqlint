'use strict';
// Pure helpers (no "vscode" import) so they can be unit-tested with node --test.

const DOCS_BASE = 'https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/';

/**
 * @typedef {{ ruleId: string|null, ruleName: string|null, severity: 1|2, message: string, line: number, column: number,
 *   endLine: number, endColumn: number, hint?: string,
 *   fix?: { line: number, column: number, endLine: number, endColumn: number, text: string } }} LintMessage
 * @typedef {{ startLine: number, startChar: number, endLine: number, endChar: number }} Range0
 * @typedef {{ range: Range0, severity: 'error'|'warning', message: string, code: string, docsUrl: string|null, fix: null | { range: Range0, text: string }, ruleId: string|null, ruleName: string|null }} DiagnosticSpec
 */

/**
 * Convert 1-based lint positions to 0-based editor ranges, widening empty ranges to one char.
 * @param {number} line @param {number} column @param {number} endLine @param {number} endColumn
 * @returns {Range0}
 */
function toRange(line, column, endLine, endColumn) {
  const r = { startLine: line - 1, startChar: column - 1, endLine: endLine - 1, endChar: endColumn - 1 };
  if (r.endLine < r.startLine || (r.endLine === r.startLine && r.endChar <= r.startChar)) {
    r.endLine = r.startLine;
    r.endChar = r.startChar + 1;
  }
  return r;
}

/**
 * @param {LintMessage[]} messages
 * @returns {DiagnosticSpec[]}
 */
function toDiagnosticSpecs(messages) {
  return messages.map((m) => ({
    range: toRange(m.line, m.column, m.endLine, m.endColumn),
    severity: m.severity === 2 ? 'error' : 'warning',
    message: diagnosticMessage(m),
    code: m.ruleId ? `${m.ruleId} ${m.ruleName}` : 'reqlint',
    docsUrl: m.ruleId ? `${DOCS_BASE}${m.ruleId}.md` : null,
    ruleId: m.ruleId,
    ruleName: m.ruleName,
    fix: m.fix ? { range: toRange(m.fix.line, m.fix.column, m.fix.endLine, m.fix.endColumn), text: m.fix.text } : null,
  }));
}

/**
 * Diagnostic text: the finding as one sentence, then the fix on its own line.
 * VS Code shows the first line in the Problems panel and both in the hover.
 * @param {LintMessage} m
 */
function diagnosticMessage(m) {
  const finding = /[.?!]$/.test(m.message) ? m.message : `${m.message}.`;
  return m.hint ? `${finding}\nFix: ${m.hint}` : finding;
}

/**
 * Shorten text for a menu title, ending in an ellipsis when cut.
 * @param {string} text
 * @param {number} max
 */
function clip(text, max) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/**
 * Quick-fix title in VS Code's own style: sentence case, says exactly what changes.
 * @param {string} original the text the fix replaces
 * @param {string} replacement
 * @returns {string}
 */
function fixTitle(original, replacement) {
  const before = original.trim();
  const after = replacement.trim();
  if (!after) return before ? `Remove "${clip(before, 40)}"` : 'Remove the flagged text';
  if (before && before.length <= 24 && after.length <= 24) return `Replace "${before}" with "${after}"`;
  return `Rewrite as "${clip(after, 56)}"`;
}

/**
 * Titles for the other quick fixes.
 * @param {string} ruleId
 * @param {string | null} ruleName
 */
function ruleActionTitles(ruleId, ruleName) {
  const rule = ruleName ? `${ruleId} (${ruleName})` : ruleId;
  return { disable: `Disable ${rule} for this line`, docs: `Show documentation for ${rule}` };
}

/**
 * The comment line that disables a rule on the next line, for a file name.
 * @param {string} fileName
 * @param {string} ruleId
 * @param {string} indent
 * @returns {string | null} null when the format has no comment syntax (CSV)
 */
function disableComment(fileName, ruleId, indent) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.csv')) return null;
  if (lower.endsWith('.feature')) return `${indent}# reqlint-disable-next-line ${ruleId}\n`;
  return `${indent}<!-- reqlint-disable-next-line ${ruleId} -->\n`;
}

module.exports = { toDiagnosticSpecs, toRange, disableComment, diagnosticMessage, fixTitle, ruleActionTitles, DOCS_BASE };
