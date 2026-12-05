// Shared helpers for formatters.

import { relative, sep } from 'node:path';

/** Escape text for HTML/SVG/XML output. @param {unknown} s */
export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Escape text inside a Markdown table cell. @param {unknown} s */
export function escapeMd(s) {
  return String(s)
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\r?\n/g, ' ');
}

/**
 * Relative posix path for display.
 * @param {string} cwd
 * @param {string} p
 */
export function displayPath(cwd, p) {
  const rel = relative(cwd, p);
  return (rel && !rel.startsWith('..') ? rel : p).split(sep).join('/');
}

/** @param {number} sev */
export const sevName = (sev) => (sev === 2 ? 'error' : 'warning');
