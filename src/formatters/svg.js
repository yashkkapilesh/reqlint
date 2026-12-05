// Self-contained SVG share card (no external fonts or images).

import { countLabel, summarize } from '../summary.js';
import { escapeHtml } from './util.js';

/** @type {import('./index.js').Formatter} */
export function svg(results) {
  const s = summarize(results);
  const W = 640;
  const H = 350;
  const ok = !s.errorCount && !s.warningCount;
  const accent = s.errorCount ? '#d1242f' : s.warningCount ? '#bf8700' : '#1a7f37';
  const status = ok ? 'Clean spec' : countLabel(s.errorCount, s.warningCount);
  const top = s.byRule.slice(0, 5);
  const max = Math.max(1, ...top.map((r) => r.count));
  const font = "font-family=\"-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif\"";
  const bars = top
    .map((r, i) => {
      const y = 178 + i * 28;
      const w = Math.round((r.count / max) * 250);
      const color = r.errors ? '#d1242f' : '#bf8700';
      return [
        `<text x="32" y="${y + 14}" font-size="13" fill="#57606a" ${font}>${escapeHtml(`${r.ruleId} ${r.ruleName}`)}</text>`,
        `<rect x="330" y="${y + 2}" width="${w}" height="16" rx="3" fill="${color}" opacity="0.85"/>`,
        `<text x="${336 + w}" y="${y + 15}" font-size="13" fill="#24292f" ${font}>${r.count}</text>`,
      ].join('');
    })
    .join('\n  ');
  const empty = ok
    ? `<text x="32" y="210" font-size="16" fill="#1a7f37" ${font}>Every requirement passed all enabled rules.</text>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="reqlint: ${escapeHtml(status)}">
  <title>reqlint: ${escapeHtml(status)}</title>
  <rect width="${W}" height="${H}" rx="16" fill="#ffffff" stroke="#d0d7de"/>
  <rect x="0" y="0" width="12" height="${H}" rx="6" fill="${accent}"/>
  <text x="32" y="48" font-size="18" font-weight="600" fill="#57606a" ${font}>reqlint · ESLint for requirements</text>
  <text x="32" y="96" font-size="36" font-weight="700" fill="${accent}" ${font}>${escapeHtml(status)}</text>
  <text x="32" y="130" font-size="15" fill="#24292f" ${font}>${escapeHtml(`${s.requirements} requirements · ${s.stories} stories · ${s.criteria} criteria · ${s.files} file${s.files === 1 ? '' : 's'}`)}</text>
  <text x="32" y="164" font-size="13" font-weight="600" fill="#57606a" ${font}>${ok ? '' : 'Top rules'}</text>
  ${bars}${empty}
  <text x="${W - 32}" y="${H - 12}" font-size="12" text-anchor="end" fill="#8c959f" ${font}>github.com/yashkkapilesh/reqlint</text>
</svg>
`;
}
