'use strict';
// Pure helpers (no "vscode" import) so they can be unit-tested with node --test.

const DOCS_BASE = 'https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/';

/**
 * @typedef {{ ruleId: string|null, ruleName: string|null, severity: 1|2, message: string, line: number, column: number,
 *   endLine: number, endColumn: number, hint?: string,
 *   fix?: { line: number, column: number, endLine: number, endColumn: number, text: string } }} LintMessage
 * @typedef {{ startLine: number, startChar: number, endLine: number, endChar: number }} Range0
 * @typedef {{ range: Range0, severity: 'error'|'warning', message: string, code: string, docsUrl: string|null, fix: null | { range: Range0, text: string }, ruleId: string|null }} DiagnosticSpec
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
    message: m.hint ? `${m.message}\nHint: ${m.hint}` : m.message,
    code: m.ruleId ? `${m.ruleId} ${m.ruleName}` : 'reqlint',
    docsUrl: m.ruleId ? `${DOCS_BASE}${m.ruleId}.md` : null,
    ruleId: m.ruleId,
    fix: m.fix ? { range: toRange(m.fix.line, m.fix.column, m.fix.endLine, m.fix.endColumn), text: m.fix.text } : null,
  }));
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

module.exports = { toDiagnosticSpecs, toRange, disableComment, DOCS_BASE };
