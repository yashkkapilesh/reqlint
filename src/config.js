// Configuration loading: .reqlintrc.json discovery, presets, extends, rule overrides.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { buildWordLists } from './words.js';
import { DEFAULT_ID_PATTERN, DEFAULT_SECTION_PATTERN } from './parsers/builder.js';

export const CONFIG_FILENAMES = ['.reqlintrc.json', '.reqlintrc'];
export const PRESETS = ['reqlint:recommended', 'reqlint:strict'];
const MAX_CONFIG_BYTES = 1024 * 1024;
const TOP_LEVEL_KEYS = new Set([
  '$schema',
  'root',
  'extends',
  'rules',
  'words',
  'allowWords',
  'ignorePatterns',
  'idPattern',
  'sectionPattern',
  'csv',
  'maxFileSize',
]);

export class ConfigError extends Error {}

/**
 * @typedef {0|1|2} Severity
 * @typedef {{ severity: Severity, options: Record<string, any> }} RuleSetting
 * @typedef {{
 *   rules: Map<string, RuleSetting>,
 *   words: Record<string, Record<string, string>>,
 *   ignorePatterns: string[],
 *   idPattern: string,
 *   sectionPattern: string,
 *   csv: Record<string, string[]>,
 *   maxFileSize: number,
 *   configPath: string | null,
 *   baseDir: string,
 *   preset: string,
 * }} ResolvedConfig
 * @typedef {{
 *   extends?: string | string[],
 *   rules?: Record<string, any>,
 *   words?: Record<string, string[]>,
 *   allowWords?: string[],
 *   ignorePatterns?: string[],
 *   idPattern?: string,
 *   sectionPattern?: string,
 *   csv?: Record<string, string | string[]>,
 *   maxFileSize?: number,
 *   root?: boolean,
 * }} RawConfig
 */

/**
 * @param {any} value
 * @param {string} where
 * @returns {Severity}
 */
export function parseSeverity(value, where) {
  if (value === 0 || value === 'off') return 0;
  if (value === 1 || value === 'warn' || value === 'warning') return 1;
  if (value === 2 || value === 'error') return 2;
  throw new ConfigError(`${where}: invalid severity ${JSON.stringify(value)} (use "off", "warn" or "error")`);
}

/**
 * Find the nearest config file walking up from a directory.
 * @param {string} startDir
 * @returns {string | null}
 */
export function findConfigFile(startDir) {
  let dir = resolve(startDir);
  for (;;) {
    for (const name of CONFIG_FILENAMES) {
      const p = join(dir, name);
      if (existsSync(p) && statSync(p).isFile()) return p;
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * Read and parse a JSON config file.
 * @param {string} path
 * @returns {RawConfig}
 */
export function readConfigFile(path) {
  let text;
  try {
    if (statSync(path).size > MAX_CONFIG_BYTES) throw new ConfigError(`${path}: config file is larger than 1 MB`);
    text = readFileSync(path, 'utf8');
  } catch (err) {
    if (err instanceof ConfigError) throw err;
    throw new ConfigError(`Cannot read config ${path}: ${/** @type {Error} */ (err).message}`);
  }
  let data;
  try {
    data = JSON.parse(text.replace(/^﻿/, ''));
  } catch (err) {
    throw new ConfigError(`${path}: invalid JSON (${/** @type {Error} */ (err).message})`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new ConfigError(`${path}: config must be a JSON object`);
  for (const key of Object.keys(data)) {
    if (!TOP_LEVEL_KEYS.has(key)) throw new ConfigError(`${path}: unknown config key "${key}"`);
  }
  return data;
}

/**
 * Preset rule settings.
 * @param {import('./registry.js').Registry} registry
 * @param {string} preset
 * @returns {Map<string, RuleSetting>}
 */
export function presetRules(registry, preset) {
  const strict = preset === 'reqlint:strict' || preset === 'strict';
  if (!strict && !(preset === 'reqlint:recommended' || preset === 'recommended')) {
    throw new ConfigError(`Unknown preset "${preset}" (use reqlint:recommended or reqlint:strict)`);
  }
  /** @type {Map<string, RuleSetting>} */
  const map = new Map();
  for (const rule of registry.rules) {
    const m = rule.meta;
    const sevName = strict ? m.strictSeverity || (m.severity === 'off' ? 'warn' : 'error') : m.severity;
    map.set(m.id, {
      severity: parseSeverity(sevName, m.id),
      options: { ...(m.options || {}), ...(strict ? m.strictOptions || {} : {}) },
    });
  }
  return map;
}

/**
 * Apply a rules block to a settings map.
 * @param {import('./registry.js').Registry} registry
 * @param {Map<string, RuleSetting>} map
 * @param {Record<string, any>} rules
 * @param {string} where
 */
export function applyRules(registry, map, rules, where) {
  for (const [key, value] of Object.entries(rules || {})) {
    const rule = registry.get(key);
    if (!rule) throw new ConfigError(`${where}: unknown rule "${key}" (run "reqlint --list-rules")`);
    const current = map.get(rule.meta.id) || { severity: 0, options: { ...(rule.meta.options || {}) } };
    if (Array.isArray(value)) {
      const [sev, opts] = value;
      if (opts !== undefined && (typeof opts !== 'object' || opts === null || Array.isArray(opts))) {
        throw new ConfigError(`${where}: options for ${key} must be an object`);
      }
      map.set(rule.meta.id, { severity: parseSeverity(sev, `${where} ${key}`), options: { ...current.options, ...(opts || {}) } });
    } else {
      map.set(rule.meta.id, { severity: parseSeverity(value, `${where} ${key}`), options: current.options });
    }
  }
}

/**
 * @param {string|string[]|undefined} v
 * @returns {string[]}
 */
const toList = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

/**
 * Resolve configuration.
 * @param {import('./registry.js').Registry} registry
 * @param {{
 *   cwd?: string,
 *   configFile?: string | null,
 *   useConfigFile?: boolean,
 *   preset?: string,
 *   ruleOverrides?: string[],
 *   ignorePatterns?: string[],
 *   inline?: RawConfig,
 * }} [opts]
 * @returns {ResolvedConfig}
 */
export function resolveConfig(registry, opts = {}) {
  const cwd = opts.cwd || process.cwd();
  let configPath = null;
  if (opts.configFile) {
    configPath = resolve(cwd, opts.configFile);
    if (!existsSync(configPath)) throw new ConfigError(`Config file not found: ${configPath}`);
  } else if (opts.useConfigFile !== false) {
    configPath = findConfigFile(cwd);
  }

  /** @type {RawConfig[]} chain from base to leaf */
  const chain = [];
  /** @type {string[]} */
  const presetsSeen = [];
  const seen = new Set();
  /**
   * @param {RawConfig} cfg
   * @param {string} baseDir
   * @param {number} depth
   */
  const visit = (cfg, baseDir, depth) => {
    if (depth > 10) throw new ConfigError('Config "extends" chain is too deep');
    for (const ext of toList(cfg.extends)) {
      if (PRESETS.includes(ext) || ext === 'recommended' || ext === 'strict') {
        presetsSeen.push(ext.startsWith('reqlint:') ? ext : `reqlint:${ext}`);
        continue;
      }
      if (!/\.json$/i.test(ext)) throw new ConfigError(`extends "${ext}": only reqlint presets or relative .json files are supported`);
      const p = isAbsolute(ext) ? ext : resolve(baseDir, ext);
      if (seen.has(p)) throw new ConfigError(`Circular extends: ${p}`);
      seen.add(p);
      visit(readConfigFile(p), dirname(p), depth + 1);
    }
    chain.push(cfg);
  };
  if (configPath) {
    seen.add(configPath);
    visit(readConfigFile(configPath), dirname(configPath), 0);
  }
  if (opts.inline) visit(opts.inline, cwd, 0);

  const preset = opts.preset
    ? opts.preset.startsWith('reqlint:')
      ? opts.preset
      : `reqlint:${opts.preset}`
    : presetsSeen.includes('reqlint:strict')
      ? 'reqlint:strict'
      : 'reqlint:recommended';
  const rules = presetRules(registry, preset);

  /** @type {Record<string, string[]>} */
  const extraWords = {};
  /** @type {string[]} */
  const allowWords = [];
  /** @type {string[]} */
  const ignorePatterns = [];
  let idPattern = DEFAULT_ID_PATTERN;
  let sectionPattern = DEFAULT_SECTION_PATTERN;
  /** @type {Record<string, string[]>} */
  const csv = {};
  let maxFileSize = 5 * 1024 * 1024;

  for (const cfg of chain) {
    const where = configPath || 'config';
    applyRules(registry, rules, cfg.rules || {}, where);
    for (const [list, words] of Object.entries(cfg.words || {})) {
      if (!Array.isArray(words)) throw new ConfigError(`${where}: words.${list} must be an array of strings`);
      extraWords[list] = [...(extraWords[list] || []), ...words.map(String)];
    }
    allowWords.push(...toList(cfg.allowWords).map(String));
    ignorePatterns.push(...toList(cfg.ignorePatterns).map(String));
    if (cfg.idPattern) idPattern = checkRegExp(cfg.idPattern, 'idPattern');
    if (cfg.sectionPattern) sectionPattern = checkRegExp(cfg.sectionPattern, 'sectionPattern');
    for (const [k, v] of Object.entries(cfg.csv || {})) csv[k] = toList(/** @type {any} */ (v)).map(String);
    if (typeof cfg.maxFileSize === 'number' && cfg.maxFileSize > 0) maxFileSize = cfg.maxFileSize;
  }
  for (const o of opts.ruleOverrides || []) {
    const m = o.match(/^([\w-]+)\s*[:=]\s*(off|warn|error|[012])$/i);
    if (!m) throw new ConfigError(`--rule "${o}": expected RULE:off|warn|error`);
    applyRules(registry, rules, { [m[1]]: /^\d$/.test(m[2]) ? Number(m[2]) : m[2].toLowerCase() }, '--rule');
  }
  ignorePatterns.push(...(opts.ignorePatterns || []));

  return {
    rules,
    words: buildWordLists(extraWords, allowWords),
    ignorePatterns,
    idPattern,
    sectionPattern,
    csv,
    maxFileSize,
    configPath,
    baseDir: configPath ? dirname(configPath) : cwd,
    preset,
  };
}

/**
 * @param {string} source
 * @param {string} name
 */
function checkRegExp(source, name) {
  if (typeof source !== 'string' || source.length > 500) throw new ConfigError(`${name} must be a string of at most 500 characters`);
  try {
    new RegExp(source);
  } catch (err) {
    throw new ConfigError(`${name} is not a valid regular expression: ${/** @type {Error} */ (err).message}`);
  }
  return source;
}

/**
 * Serialisable view of a resolved config (for --print-config).
 * @param {ResolvedConfig} cfg
 * @param {import('./registry.js').Registry} registry
 */
export function describeConfig(cfg, registry) {
  /** @type {Record<string, any>} */
  const rules = {};
  for (const rule of registry.rules) {
    const s = cfg.rules.get(rule.meta.id);
    if (!s) continue;
    const sev = ['off', 'warn', 'error'][s.severity];
    rules[`${rule.meta.id} ${rule.meta.name}`] = Object.keys(s.options).length ? [sev, s.options] : sev;
  }
  return {
    configPath: cfg.configPath,
    preset: cfg.preset,
    rules,
    ignorePatterns: cfg.ignorePatterns,
    idPattern: cfg.idPattern,
    sectionPattern: cfg.sectionPattern,
    csv: cfg.csv,
    maxFileSize: cfg.maxFileSize,
  };
}
