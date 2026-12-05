// Shields.io endpoint badge JSON and static badge URL.

import { countLabel, summarize } from '../summary.js';

/**
 * @param {import('../engine.js').LintResult[]} results
 */
export function badgeData(results) {
  const s = summarize(results);
  const color = s.errorCount ? 'red' : s.warningCount ? 'yellow' : 'brightgreen';
  return { schemaVersion: 1, label: 'reqlint', message: countLabel(s.errorCount, s.warningCount), color };
}

/** @type {import('./index.js').Formatter} */
export function badge(results) {
  return `${JSON.stringify(badgeData(results))}\n`;
}

/**
 * Static shields.io badge URL for READMEs.
 * @param {{ label: string, message: string, color: string }} data
 */
export function staticBadgeUrl(data) {
  /** @param {string} s */
  const enc = (s) => encodeURIComponent(s.replace(/-/g, '--').replace(/_/g, '__'));
  return `https://img.shields.io/badge/${enc(data.label)}-${enc(data.message)}-${data.color}`;
}
