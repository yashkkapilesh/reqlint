// Formatter registry.

import { badge } from './badge.js';
import { github } from './github.js';
import { html } from './html.js';
import { json } from './json.js';
import { markdown } from './markdown.js';
import { sarif } from './sarif.js';
import { stylish } from './stylish.js';
import { svg } from './svg.js';

/**
 * @typedef {{
 *   cwd: string,
 *   version: string,
 *   rules: import('../registry.js').Rule[],
 *   sources: Map<string, string[]>,
 *   color?: boolean,
 *   fixSuggestions?: boolean,
 *   preset?: string,
 * }} FormatterContext
 * @typedef {(results: import('../engine.js').LintResult[], ctx: FormatterContext) => string} Formatter
 */

/** @type {Record<string, Formatter>} */
export const FORMATS = { stylish, json, sarif, markdown, github, html, svg, badge };

const ALIASES = { md: 'markdown', text: 'stylish', annotations: 'github' };

/**
 * @param {string} name
 * @returns {Formatter}
 */
export function getFormatter(name) {
  const key = ALIASES[/** @type {keyof typeof ALIASES} */ (name)] || name;
  const f = FORMATS[key];
  if (!f) throw new Error(`Unknown format "${name}". Use one of: ${Object.keys(FORMATS).join(', ')}, md`);
  return f;
}
