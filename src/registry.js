// Rule registry. Every file in rules/ exports `meta` and `check(context)`.
// Extra rule directories can be loaded with --rulesdir (explicit opt-in only;
// rules are JavaScript and run with your privileges).

import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/**
 * @typedef {'off'|'warn'|'error'} SeverityName
 * @typedef {{
 *   id: string,
 *   name: string,
 *   category: string,
 *   description: string,
 *   severity: SeverityName,
 *   strictSeverity?: SeverityName,
 *   appliesTo?: import('./parsers/builder.js').UnitKind[],
 *   options?: Record<string, unknown>,
 *   strictOptions?: Record<string, unknown>,
 *   docs: { rationale: string, bad: string[], good: string[], fix?: string, references?: string[] },
 * }} RuleMeta
 * @typedef {{ meta: RuleMeta, check: (context: import('./engine.js').RuleContext) => void }} Rule
 */

export const BUILTIN_RULES_DIR = fileURLToPath(new URL('../rules/', import.meta.url));

/**
 * Validate a rule module's shape.
 * @param {any} mod
 * @param {string} file
 * @returns {Rule}
 */
export function validateRule(mod, file) {
  const meta = mod && mod.meta;
  if (!meta || typeof mod.check !== 'function') throw new Error(`Rule ${file} must export "meta" and a "check" function`);
  for (const key of ['id', 'name', 'description', 'severity']) {
    if (typeof meta[key] !== 'string' || !meta[key]) throw new Error(`Rule ${file}: meta.${key} is required`);
  }
  if (!/^[A-Z][A-Z0-9]*\d{3}$/.test(meta.id)) throw new Error(`Rule ${file}: meta.id must look like REQ001 or ACME001`);
  if (!/^[a-z][a-z0-9-]*$/.test(meta.name)) throw new Error(`Rule ${file}: meta.name must be kebab-case`);
  if (!['off', 'warn', 'error'].includes(meta.severity)) throw new Error(`Rule ${file}: meta.severity must be off|warn|error`);
  if (!meta.docs || !Array.isArray(meta.docs.bad) || !Array.isArray(meta.docs.good)) {
    throw new Error(`Rule ${file}: meta.docs.bad and meta.docs.good examples are required`);
  }
  return { meta, check: mod.check };
}

/**
 * Load all rule modules from a directory (sorted by file name for determinism).
 * @param {string} dir
 * @returns {Promise<Rule[]>}
 */
export async function loadRulesFromDir(dir) {
  const abs = resolve(dir);
  const files = readdirSync(abs)
    .filter((f) => /\.(m?js)$/.test(f) && !f.startsWith('_') && f !== 'index.js')
    .sort();
  /** @type {Rule[]} */
  const rules = [];
  for (const f of files) {
    const mod = await import(pathToFileURL(join(abs, f)).href);
    rules.push(validateRule(mod, f));
  }
  return rules;
}

/** @type {Promise<Rule[]> | null} */
let builtinCache = null;

/**
 * Load the built-in rules (cached).
 * @returns {Promise<Rule[]>}
 */
export function loadBuiltinRules() {
  if (!builtinCache) builtinCache = loadRulesFromDir(BUILTIN_RULES_DIR);
  return builtinCache;
}

/**
 * Build a registry from rule lists, checking for duplicate IDs and names.
 * @param {Rule[][]} lists
 */
export function createRegistry(...lists) {
  /** @type {Map<string, Rule>} */
  const byKey = new Map();
  /** @type {Rule[]} */
  const all = [];
  for (const rule of lists.flat()) {
    const id = rule.meta.id.toLowerCase();
    const name = rule.meta.name.toLowerCase();
    if (byKey.has(id) || byKey.has(name)) throw new Error(`Duplicate rule ${rule.meta.id} ${rule.meta.name}`);
    byKey.set(id, rule);
    byKey.set(name, rule);
    all.push(rule);
  }
  all.sort((a, b) => a.meta.id.localeCompare(b.meta.id));
  return {
    rules: all,
    /** @param {string} key rule ID or name, case-insensitive */
    get(key) {
      return byKey.get(String(key).toLowerCase());
    },
  };
}

/** @typedef {ReturnType<typeof createRegistry>} Registry */
