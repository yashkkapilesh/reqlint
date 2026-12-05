// The lint engine: runs enabled rules over parsed documents and collects messages.

import { collectDirectives } from './directives.js';
import { parseDocument } from './parsers/index.js';
import { findTerms, locate, lookupHint } from './text.js';

/**
 * @typedef {import('./parsers/builder.js').LintDocument} LintDocument
 * @typedef {import('./parsers/builder.js').Unit} Unit
 * @typedef {import('./parsers/builder.js').UnitKind} UnitKind
 * @typedef {import('./config.js').ResolvedConfig} ResolvedConfig
 * @typedef {import('./registry.js').Registry} Registry
 * @typedef {{ line: number, column: number, endLine: number, endColumn: number, text: string }} Fix
 * @typedef {{
 *   ruleId: string | null,
 *   ruleName: string | null,
 *   severity: 1 | 2,
 *   message: string,
 *   line: number,
 *   column: number,
 *   endLine: number,
 *   endColumn: number,
 *   hint?: string,
 *   fix?: Fix,
 *   fatal?: boolean,
 * }} LintMessage
 * @typedef {{
 *   filePath: string,
 *   messages: LintMessage[],
 *   errorCount: number,
 *   warningCount: number,
 *   stats: { requirements: number, stories: number, criteria: number, scenarios: number },
 *   source?: string,
 * }} LintResult
 * @typedef {{
 *   definitions: Map<string, Array<{ path: string, line: number, column: number }>>,
 *   definedIds: Set<string>,
 *   idPrefixes: Set<string>,
 * }} Project
 * @typedef {{
 *   unit?: Unit,
 *   index?: number,
 *   length?: number,
 *   line?: number,
 *   column?: number,
 *   endLine?: number,
 *   endColumn?: number,
 *   message: string,
 *   hint?: string,
 *   fix?: { index: number, length: number, text: string },
 * }} Report
 * @typedef {{
 *   document: LintDocument,
 *   project: Project,
 *   options: Record<string, any>,
 *   words: Record<string, Record<string, string>>,
 *   ruleId: string,
 *   units: (kinds?: UnitKind[]) => Unit[],
 *   findTerms: (unit: Unit, list: string) => Array<import('./text.js').TermHit & { hint: string }>,
 *   report: (r: Report) => void,
 * }} RuleContext
 */

export const DOCS_BASE = 'https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/';

/** @param {string} id */
export function idPrefix(id) {
  return id.replace(/[-_.]?\d.*$/, '').toUpperCase();
}

/**
 * Build cross-document context (ID definitions) used by traceability rules.
 * @param {LintDocument[]} docs
 * @returns {Project}
 */
export function buildProject(docs) {
  /** @type {Project['definitions']} */
  const definitions = new Map();
  for (const doc of docs) {
    for (const d of doc.definitions) {
      const list = definitions.get(d.id) || [];
      list.push({ path: doc.path, line: d.line, column: d.column });
      definitions.set(d.id, list);
    }
  }
  return {
    definitions,
    definedIds: new Set(definitions.keys()),
    idPrefixes: new Set([...definitions.keys()].map(idPrefix)),
  };
}

const DEFAULT_KINDS = /** @type {UnitKind[]} */ (['requirement', 'story', 'criterion', 'step', 'title']);

/**
 * Lint one parsed document.
 * @param {LintDocument} doc
 * @param {{ registry: Registry, config: ResolvedConfig, project: Project, inlineConfig?: boolean }} env
 * @returns {LintResult}
 */
export function lintDocument(doc, env) {
  /** @type {LintMessage[]} */
  const messages = [];
  const stats = {
    requirements: doc.units.filter((u) => u.kind === 'requirement').length,
    stories: doc.stories.length,
    criteria: doc.units.filter((u) => u.kind === 'criterion').length,
    scenarios: doc.scenarios.length,
  };
  if (doc.fatal) {
    messages.push({ ruleId: null, ruleName: null, severity: 2, fatal: true, message: doc.fatal, line: 1, column: 1, endLine: 1, endColumn: 1 });
    return { filePath: doc.path, messages, errorCount: 1, warningCount: 0, stats };
  }
  const directives = env.inlineConfig === false ? null : collectDirectives(doc.lines);
  for (const rule of env.registry.rules) {
    const setting = env.config.rules.get(rule.meta.id);
    if (!setting || setting.severity === 0) continue;
    const severity = /** @type {1|2} */ (setting.severity);
    const kinds = rule.meta.appliesTo || DEFAULT_KINDS;
    /** @type {RuleContext} */
    const ctx = {
      document: doc,
      project: env.project,
      options: setting.options,
      words: env.config.words,
      ruleId: rule.meta.id,
      units: (k = kinds) => doc.units.filter((u) => k.includes(u.kind)),
      findTerms: (unit, list) =>
        findTerms(unit.clean, Object.keys(env.config.words[list] || {})).map((h) => ({
          ...h,
          hint: lookupHint(env.config.words[list] || {}, h.term) || 'replace with a measurable criterion',
        })),
      report: (r) => {
        const msg = toMessage(r, rule.meta, severity);
        if (directives && directives.isDisabled(rule.meta.id, rule.meta.name, msg.line)) return;
        messages.push(msg);
      },
    };
    try {
      rule.check(ctx);
    } catch (err) {
      messages.push({
        ruleId: rule.meta.id,
        ruleName: rule.meta.name,
        severity: 2,
        fatal: true,
        message: `Rule crashed: ${/** @type {Error} */ (err).message}`,
        line: 1,
        column: 1,
        endLine: 1,
        endColumn: 1,
      });
    }
  }
  const seen = new Set();
  const unique = messages.filter((m) => {
    const k = `${m.ruleId}|${m.line}|${m.column}|${m.message}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  unique.sort((a, b) => a.line - b.line || a.column - b.column || String(a.ruleId).localeCompare(String(b.ruleId)));
  return {
    filePath: doc.path,
    messages: unique,
    errorCount: unique.filter((m) => m.severity === 2).length,
    warningCount: unique.filter((m) => m.severity === 1).length,
    stats,
  };
}

/**
 * @param {Report} r
 * @param {import('./registry.js').RuleMeta} meta
 * @param {1|2} severity
 * @returns {LintMessage}
 */
function toMessage(r, meta, severity) {
  /** @type {LintMessage} */
  let msg;
  if (r.unit) {
    const start = r.index ?? 0;
    const len = r.length ?? (r.index === undefined ? r.unit.text.length : 0);
    const a = locate(r.unit.run, start);
    const b = locate(r.unit.run, start + len);
    msg = { ruleId: meta.id, ruleName: meta.name, severity, message: r.message, line: a.line, column: a.column, endLine: b.line, endColumn: b.column };
    if (r.fix) {
      const fa = locate(r.unit.run, r.fix.index);
      const fb = locate(r.unit.run, r.fix.index + r.fix.length);
      msg.fix = { line: fa.line, column: fa.column, endLine: fb.line, endColumn: fb.column, text: r.fix.text };
    }
  } else {
    const line = Math.max(1, r.line ?? 1);
    const column = Math.max(1, r.column ?? 1);
    msg = {
      ruleId: meta.id,
      ruleName: meta.name,
      severity,
      message: r.message,
      line,
      column,
      endLine: r.endLine ?? line,
      endColumn: r.endColumn ?? column,
    };
  }
  if (r.hint) msg.hint = r.hint;
  return msg;
}

/**
 * Parse and lint a set of in-memory sources (no file system access).
 * @param {Array<{ path: string, text: string, tooLarge?: boolean }>} sources
 * @param {{ registry: Registry, config: ResolvedConfig, inlineConfig?: boolean }} env
 * @returns {LintResult[]}
 */
export function lintSources(sources, env) {
  const parseOptions = { idPattern: env.config.idPattern, sectionPattern: env.config.sectionPattern, csv: env.config.csv };
  const docs = sources.map((s) => {
    if (s.tooLarge || Buffer.byteLength(s.text, 'utf8') > env.config.maxFileSize) {
      const doc = parseDocument(s.path, '', parseOptions);
      doc.fatal = `File is larger than maxFileSize (${env.config.maxFileSize} bytes); skipped`;
      return doc;
    }
    return parseDocument(s.path, s.text, parseOptions);
  });
  const project = buildProject(docs);
  return docs.map((doc) => lintDocument(doc, { ...env, project }));
}
