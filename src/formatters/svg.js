// Self-contained 1200x630 SVG share card: the finding on a highlighter-yellow field
// (calm green when clean) next to a minimap of the linted documents.

import { basename } from 'node:path';
import { summarize } from '../summary.js';
import { COLORS, SANS, fitText, fontFaces, headline, humanRule, minimapRows, minimapSvg, plural, textWidth, truncate } from './design.js';
import { escapeHtml } from './util.js';

const W = 1200;
const H = 630;
const M = 64;
const LEFT_W = 512;
const PAGE = { x: 640, y: M, w: W - M - 640, h: 454 };
const MAX_COLUMNS = 4;

/**
 * @param {string} s
 * @param {number} x
 * @param {number} y
 * @param {number} size
 * @param {number} weight
 * @param {string} fill
 * @param {string} [extra]
 */
function text(s, x, y, size, weight, fill, extra = '') {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}"${extra}>${escapeHtml(s)}</text>`;
}

/**
 * File name for a minimap column: drops the extension before truncating.
 * @param {string} name
 * @param {number} more files not shown
 * @param {number} width
 */
export function columnLabel(name, more, width) {
  const suffix = more ? ` +${more}` : '';
  const full = `${name}${suffix}`;
  if (textWidth(full, 16, 600) <= width) return full;
  const stem = name.replace(/\.[^.]+$/, '');
  const sw = textWidth(suffix, 16, 600);
  return `${truncate(stem, width - sw, 16, 600)}${suffix}`;
}

/** @type {import('./index.js').Formatter} */
export function svg(results, ctx) {
  const s = summarize(results);
  const h = headline(s, results);
  const field = h.clean ? COLORS.clean : COLORS.field;
  const ink = COLORS.ink;
  const parts = [];

  // Left column: hero number + finding, figures, most common rules.
  let y = M;
  if (h.clean) {
    // Break after the comma: "0 errors," / "0 warnings", as large as fits.
    const pair = ['0 errors,', '0 warnings'];
    const t = { lines: pair, size: Math.min(96, Math.floor(LEFT_W / (textWidth(pair[1], 1, 800) + 0.01))) };
    t.lines.forEach((line, i) => parts.push(text(line, M, y + t.size * 0.78 + i * t.size * 1.02, t.size, 800, ink, ' letter-spacing="-1.5"')));
    y += t.size * 0.78 + (t.lines.length - 1) * t.size * 1.02 + 56;
    const what = [plural(s.requirements, 'requirement'), s.stories ? plural(s.stories, 'user story', 'user stories') : '', s.criteria ? plural(s.criteria, 'acceptance criterion', 'acceptance criteria') : '']
      .filter(Boolean)
      .join(', ')
      .replace(/, ([^,]*)$/, ' and $1');
    const where = s.files === 1 ? `in ${basename(results[0].filePath)}` : `across ${s.files} files`;
    const body = fitText(`${what} ${where} passed every enabled rule.`, { maxWidth: LEFT_W, size: 28, minSize: 24, maxLines: 4 });
    body.lines.forEach((line, i) => parts.push(text(line, M, y + i * body.size * 1.35, body.size, 400, ink)));
  } else {
    const hero = String(h.total);
    parts.push(text(hero, M - 6, y + 116, 160, 900, ink, ' letter-spacing="-6" class="n"'));
    y += 116 + 64;
    const t = fitText(h.noun, { maxWidth: LEFT_W, size: 52, minSize: 40, maxLines: 2, weight: 800 });
    t.lines.forEach((line, i) => parts.push(text(line, M, y + i * t.size * 1.04, t.size, 800, ink, ' letter-spacing="-1"')));
    y += (t.lines.length - 1) * t.size * 1.04 + 60;
    // Colour key doubling as the error / warning split.
    const e = plural(s.errorCount, 'error');
    const w = plural(s.warningCount, 'warning');
    parts.push(`<rect x="${M}" y="${y - 18}" width="18" height="18" fill="${COLORS.error}"/>`);
    parts.push(text(e, M + 28, y, 26, 600, ink));
    const wx = M + 28 + Math.ceil(textWidth(e, 26, 600)) + 36;
    parts.push(`<rect x="${wx}" y="${y - 18}" width="18" height="18" fill="${COLORS.warning}"/>`);
    parts.push(text(w, wx + 28, y, 26, 600, ink));
    y += 58;
    const top = s.byRule.slice(0, Math.max(0, Math.min(3, Math.floor((PAGE.y + PAGE.h - y + 26) / 38))));
    const nameX = Math.max(48, Math.ceil(Math.max(0, ...top.map((r) => textWidth(String(r.count), 26, 800)))) + 16);
    top.forEach((r, i) => {
      const ry = y + i * 38;
      parts.push(text(String(r.count), M, ry, 26, 800, ink, ' class="n"'));
      parts.push(text(truncate(humanRule(r.ruleName), LEFT_W - nameX, 26), M + nameX, ry, 26, 400, ink));
    });
  }

  // Right: the documents as an editor minimap on a white page.
  parts.push(`<rect x="${PAGE.x}" y="${PAGE.y}" width="${PAGE.w}" height="${PAGE.h}" fill="${COLORS.paper}"/>`);
  const pad = 24;
  const shown = results.slice(0, MAX_COLUMNS);
  const more = results.length - shown.length;
  const gap = 16;
  const colW = (PAGE.w - pad * 2 - gap * (shown.length - 1)) / Math.max(1, shown.length);
  const mapTop = PAGE.y + pad + 34;
  const mapH = PAGE.y + PAGE.h - pad - mapTop;
  const allRows = shown.map((r) => minimapRows(ctx.sources.get(r.filePath) || [], r.messages, Math.floor(mapH / 3)));
  const maxRows = Math.max(1, ...allRows.map((rows) => rows.length));
  const pitch = Math.min(9, mapH / maxRows);
  shown.forEach((r, i) => {
    const x = PAGE.x + pad + i * (colW + gap);
    parts.push(text(columnLabel(basename(r.filePath), more && i === shown.length - 1 ? more : 0, colW), x, PAGE.y + pad + 14, 16, 600, COLORS.ink2));
    parts.push(minimapSvg(allRows[i], { x, y: mapTop, width: colW, pitch, bar: Math.max(1.5, pitch * 0.5), gutter: 4 }));
  });

  // Footer lockup.
  const fy = H - M + 2;
  const name = 'reqlint';
  const nx = M + Math.ceil(textWidth(name, 20, 700)) + 16;
  const fam = 'Part of the PM tools family';
  parts.push(text(name, M, fy, 20, 700, ink));
  parts.push(text(fam, nx, fy, 20, 400, ink));
  parts.push(text('github.com/yashkkapilesh/reqlint', nx + Math.ceil(textWidth(fam, 20)) + 16, fy, 20, 400, ink));

  const label = h.clean ? `reqlint: ${h.title}` : `reqlint: ${h.title} (${plural(s.errorCount, 'error')}, ${plural(s.warningCount, 'warning')})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(label)}">
<title>${escapeHtml(label)}</title>
<style>${fontFaces()}
text{font-family:${SANS}}.n{font-variant-numeric:tabular-nums}</style>
<rect width="${W}" height="${H}" fill="${field}"/>
${parts.join('\n')}
</svg>
`;
}
