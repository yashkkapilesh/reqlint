// Shields.io endpoint badge JSON and static badge URL, in the reqlint palette:
// ink label, then error red, warning amber or clean green.

import { countLabel, summarize } from '../summary.js';

export const BADGE_COLORS = { error: 'E5484D', warning: 'F5A524', clean: '1F9D55', label: '111111' };

/**
 * @param {import('../engine.js').LintResult[]} results
 */
export function badgeData(results) {
  const s = summarize(results);
  const color = s.errorCount ? BADGE_COLORS.error : s.warningCount ? BADGE_COLORS.warning : BADGE_COLORS.clean;
  return { schemaVersion: 1, label: 'reqlint', message: countLabel(s.errorCount, s.warningCount), color, labelColor: BADGE_COLORS.label };
}

/** @type {import('./index.js').Formatter} */
export function badge(results) {
  return `${JSON.stringify(badgeData(results))}\n`;
}

/**
 * Static shields.io badge URL for READMEs.
 * @param {{ label: string, message: string, color: string, labelColor?: string }} data
 */
export function staticBadgeUrl(data) {
  /** @param {string} s */
  const enc = (s) => encodeURIComponent(s.replace(/-/g, '--').replace(/_/g, '__'));
  const query = data.labelColor ? `?labelColor=${encodeURIComponent(data.labelColor)}` : '';
  return `https://img.shields.io/badge/${enc(data.label)}-${enc(data.message)}-${data.color}${query}`;
}
