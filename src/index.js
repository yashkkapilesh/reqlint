// Public API for reqlint.
//
//   import { createLinter } from 'reqlint';
//   const linter = await createLinter({ cwd: process.cwd() });
//   const results = await linter.lintFiles(['docs/**/*.md']);

import { readFileSync, statSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { resolveConfig } from './config.js';
import { lintSources } from './engine.js';
import { expandPatterns } from './glob.js';
import { SUPPORTED_EXTENSIONS } from './parsers/index.js';
import { createRegistry, loadBuiltinRules, loadRulesFromDir } from './registry.js';

export { resolveConfig, describeConfig, ConfigError, findConfigFile } from './config.js';
export { lintSources, lintDocument, buildProject, DOCS_BASE } from './engine.js';
export { parseDocument, SUPPORTED_EXTENSIONS } from './parsers/index.js';
export { loadBuiltinRules, loadRulesFromDir, createRegistry } from './registry.js';
export { getFormatter, FORMATS } from './formatters/index.js';
export { summarize } from './summary.js';
export { suggestRewrite } from './suggest.js';

/**
 * @typedef {import('./engine.js').LintResult} LintResult
 * @typedef {{
 *   cwd?: string,
 *   configFile?: string | null,
 *   useConfigFile?: boolean,
 *   preset?: string,
 *   ruleOverrides?: string[],
 *   ignorePatterns?: string[],
 *   rulesDirs?: string[],
 *   inlineConfig?: boolean,
 *   inline?: import('./config.js').RawConfig,
 * }} LinterOptions
 */

/**
 * Create a linter bound to a configuration.
 * @param {LinterOptions} [options]
 */
export async function createLinter(options = {}) {
  const cwd = options.cwd || process.cwd();
  const lists = [await loadBuiltinRules()];
  for (const dir of options.rulesDirs || []) lists.push(await loadRulesFromDir(resolve(cwd, dir)));
  const registry = createRegistry(...lists);
  const config = resolveConfig(registry, { ...options, cwd });
  const env = { registry, config, inlineConfig: options.inlineConfig };
  return {
    registry,
    config,
    /**
     * Lint in-memory text.
     * @param {string} text
     * @param {string} [filePath]
     * @returns {LintResult}
     */
    lintText(text, filePath = 'stdin.md') {
      return lintSources([{ path: filePath, text }], env)[0];
    },
    /**
     * Lint several in-memory sources together (cross-file ID checks apply).
     * @param {Array<{ path: string, text: string }>} sources
     */
    lintSources(sources) {
      return lintSources(sources, env);
    },
    /**
     * Expand patterns and lint the matching files.
     * @param {string[]} patterns
     * @returns {{ results: LintResult[], unmatched: string[] }}
     */
    lintFiles(patterns) {
      const { files, unmatched } = expandPatterns(patterns, {
        cwd,
        extensions: SUPPORTED_EXTENSIONS,
        ignore: config.ignorePatterns,
        ignoreBase: config.baseDir,
      });
      const sources = files.map((f) =>
        statSync(f).size > config.maxFileSize ? { path: f, text: '', tooLarge: true } : { path: f, text: readFileSync(f, 'utf8') },
      );
      return { results: lintSources(sources, env), unmatched };
    },
    /** @param {string} p */
    relative(p) {
      return relative(cwd, p) || p;
    },
  };
}
