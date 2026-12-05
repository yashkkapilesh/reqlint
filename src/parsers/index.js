// Parser dispatch by file extension.

import { extname } from 'node:path';
import { parseMarkdown } from './markdown.js';
import { parseFeature } from './feature.js';
import { parseCsv } from './csv.js';

/** File extensions reqlint lints when expanding directories and globs. */
export const SUPPORTED_EXTENSIONS = ['.md', '.markdown', '.mdx', '.txt', '.text', '.feature', '.csv'];

/**
 * @param {string} path
 * @returns {import('./builder.js').LintDocument['format']}
 */
export function formatFor(path) {
  const ext = extname(path).toLowerCase();
  if (ext === '.feature') return 'feature';
  if (ext === '.csv') return 'csv';
  if (ext === '.txt' || ext === '.text') return 'text';
  return 'markdown';
}

/**
 * Parse any supported document.
 * @param {string} path
 * @param {string} source
 * @param {import('./builder.js').ParseOptions} options
 * @returns {import('./builder.js').LintDocument}
 */
export function parseDocument(path, source, options) {
  const format = formatFor(path);
  if (format === 'feature') return parseFeature(path, source, options);
  if (format === 'csv') return parseCsv(path, source, options);
  return parseMarkdown(path, source, options, format);
}
