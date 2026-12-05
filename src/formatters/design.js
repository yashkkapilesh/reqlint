// Shared visual language for the HTML report and the SVG card: tokens, embedded
// fonts, text fitting, the headline finding and the document minimap (the
// signature picture: every source line as a thin bar, findings as highlighter marks).

import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { escapeHtml } from './util.js';

export const COLORS = {
  paper: '#FFFFFF',
  ink: '#111111',
  ink2: '#555555',
  rule: '#E4E4E4',
  field: '#FFE45C',
  clean: '#1F9D55',
  error: '#E5484D',
  warning: '#F5A524',
  text: '#BDBDBD',
  heading: '#6B6B6B',
};

export const SANS = '"Schibsted Grotesk", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/** @type {Map<string, string>} */
const fontCache = new Map();

/**
 * Base64 of a bundled WOFF2 font, or '' when the file is missing (the fallback stack still renders).
 * @param {'schibsted-grotesk' | 'jetbrains-mono'} name
 */
export function fontData(name) {
  if (!fontCache.has(name)) {
    let data = '';
    try {
      data = readFileSync(new URL(`../assets/fonts/${name}.woff2`, import.meta.url)).toString('base64');
    } catch {
      data = '';
    }
    fontCache.set(name, data);
  }
  return /** @type {string} */ (fontCache.get(name));
}

/**
 * @font-face rules with data URIs.
 * @param {{ mono?: boolean }} [opts]
 */
export function fontFaces(opts = {}) {
  const out = [];
  const sans = fontData('schibsted-grotesk');
  if (sans) out.push(`@font-face{font-family:"Schibsted Grotesk";src:url(data:font/woff2;base64,${sans}) format("woff2");font-weight:400 900;font-style:normal}`);
  const mono = opts.mono ? fontData('jetbrains-mono') : '';
  if (mono) out.push(`@font-face{font-family:"JetBrains Mono";src:url(data:font/woff2;base64,${mono}) format("woff2");font-weight:400 700;font-style:normal}`);
  return out.join('\n');
}

// ---------------------------------------------------------------------------
// Text fitting (no font metrics at runtime: a conservative per-character estimate)

// Advance widths (1/1000 em) of ASCII 32..126 in Schibsted Grotesk at four weights,
// read from the bundled font so text can be fitted without a browser.
/** @type {Record<number, number[]>} */
const ADVANCE = {
  400: [254,240,353,654,564,850,686,199,309,309,443,635,265,488,280,444,611,343,572,576,584,580,595,531,579,594,280,268,635,635,635,529,885,700,645,703,697,585,561,718,720,354,536,660,545,868,729,770,615,770,633,613,644,673,678,935,652,623,595,310,444,310,635,500,500,551,589,551,589,573,341,555,567,242,272,552,262,873,581,597,590,590,401,513,340,581,554,812,559,548,504,327,239,327,635],
  600: [227,265,382,694,586,888,691,213,333,333,420,635,282,473,295,466,624,381,587,592,611,602,607,554,600,608,295,285,635,635,635,551,907,724,666,712,721,598,575,726,740,398,568,701,566,910,752,769,650,769,667,635,671,700,700,980,704,645,619,342,466,342,635,500,500,579,613,571,613,587,358,569,589,268,291,586,284,897,603,605,614,613,436,532,365,603,585,854,588,585,528,347,260,347,635],
  800: [192,297,418,746,614,936,699,230,364,364,392,635,304,454,314,494,640,429,606,614,645,631,624,583,626,626,314,307,635,635,635,578,937,754,693,723,752,614,594,735,767,456,610,753,593,962,783,767,695,767,712,663,707,736,729,1038,769,673,650,383,494,383,635,500,500,614,644,595,643,606,381,588,618,301,315,630,312,929,632,617,644,644,481,557,396,632,625,908,626,634,558,373,287,373,635],
  900: [176,312,437,771,628,959,702,238,379,379,377,635,314,444,323,507,648,452,616,624,662,645,632,597,639,635,323,318,635,635,635,591,951,769,707,728,768,622,603,740,779,483,630,778,605,988,798,767,717,767,733,676,725,753,742,1066,801,687,665,403,507,402,635,500,500,631,658,607,658,615,393,597,632,317,327,651,326,945,646,622,659,658,502,569,412,646,644,934,644,657,573,385,300,385,635],
};

/**
 * Rendered width of a string in Schibsted Grotesk (non-ASCII counts as 0.6em).
 * @param {string} text
 * @param {number} size font size in px
 * @param {number} [weight] 400, 600, 800 or 900 (others snap to the nearest)
 */
export function textWidth(text, size, weight = 400) {
  const key = [400, 600, 800, 900].reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a));
  const table = ADVANCE[key];
  let units = 0;
  for (const ch of String(text)) {
    const code = ch.codePointAt(0) ?? 0;
    units += code >= 32 && code <= 126 ? table[code - 32] : 600;
  }
  return (units / 1000) * size;
}

/**
 * Cut a string so it fits maxWidth, ending in an ellipsis when shortened.
 * @param {string} text
 * @param {number} maxWidth
 * @param {number} size
 * @param {number} [weight]
 */
export function truncate(text, maxWidth, size, weight = 400) {
  if (textWidth(text, size, weight) <= maxWidth) return text;
  const chars = [...text];
  while (chars.length && textWidth(`${chars.join('').trimEnd()}…`, size, weight) > maxWidth) chars.pop();
  return `${chars.join('').trimEnd()}…`;
}

/**
 * Greedy word wrap into at most maxLines, shrinking the font from size to minSize
 * before truncating the last line with an ellipsis.
 * @param {string} text
 * Multi-line results are balanced (no one-word orphan on the last line).
 * @param {{ maxWidth: number, size: number, minSize?: number, maxLines?: number, weight?: number, balance?: boolean }} o
 * @returns {{ lines: string[], size: number }}
 */
export function fitText(text, o) {
  const maxLines = o.maxLines ?? 2;
  const weight = o.weight ?? 400;
  const minSize = o.minSize ?? o.size;
  const words = String(text).split(/\s+/).filter(Boolean);
  for (let size = o.size; size >= minSize; size -= 2) {
    const lines = wrap(words, o.maxWidth, size, weight);
    if (lines.length <= maxLines && lines.every((l) => textWidth(l, size, weight) <= o.maxWidth)) {
      return { lines: o.balance === false ? lines : balance(words, lines.length, o.maxWidth, size, weight), size };
    }
  }
  const lines = wrap(words, o.maxWidth, minSize, weight);
  const kept = lines.slice(0, maxLines);
  const rest = lines.slice(maxLines - 1).join(' ');
  kept[kept.length - 1] = truncate(lines.length > maxLines ? `${rest}…` : rest, o.maxWidth, minSize, weight);
  return { lines: kept.map((l) => l.replace(/……$/, '…')), size: minSize };
}

/**
 * Narrow the measure as far as possible without adding a line, so lines come out even.
 * @param {string[]} words
 * @param {number} count
 * @param {number} maxWidth
 * @param {number} size
 * @param {number} weight
 */
function balance(words, count, maxWidth, size, weight) {
  let best = wrap(words, maxWidth, size, weight);
  if (count < 2) return best;
  for (let w = maxWidth - 8; w > maxWidth / count - 8; w -= 8) {
    const lines = wrap(words, w, size, weight);
    if (lines.length > count || lines.some((l) => textWidth(l, size, weight) > w && l.includes(' '))) break;
    best = lines;
  }
  return best;
}

/**
 * @param {string[]} words
 * @param {number} maxWidth
 * @param {number} size
 * @param {number} weight
 */
function wrap(words, maxWidth, size, weight) {
  /** @type {string[]} */
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && textWidth(next, size, weight) > maxWidth) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

// ---------------------------------------------------------------------------
// Words

/** @param {number} n @param {string} one @param {string} [many] */
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "unmeasurable-performance" -> "unmeasurable performance" @param {string} name */
export const humanRule = (name) => String(name).replace(/-/g, ' ');

/**
 * "5 requirements, 4 user stories and 2 scenarios", leaving out zero counts.
 * @param {{ requirements: number, stories: number, criteria: number, scenarios: number }} st
 */
export function statList(st) {
  const parts = [
    st.requirements ? plural(st.requirements, 'requirement') : '',
    st.stories ? plural(st.stories, 'user story', 'user stories') : '',
    st.criteria ? plural(st.criteria, 'acceptance criterion', 'acceptance criteria') : '',
    st.scenarios ? plural(st.scenarios, 'scenario') : '',
  ].filter(Boolean);
  if (!parts.length) return 'no requirements';
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/**
 * The finding used as the title of the report and the card.
 * @param {import('../summary.js').Summary} s
 * @param {import('../engine.js').LintResult[]} results
 */
export function headline(s, results) {
  const total = s.errorCount + s.warningCount;
  if (!total) return { clean: true, total, title: '0 errors, 0 warnings', noun: '' };
  const where =
    s.files === 1
      ? `in ${basename(results[0].filePath)}`
      : s.filesWithProblems === s.files
        ? `in ${s.files} files`
        : `in ${s.filesWithProblems} of ${s.files} files`;
  return { clean: false, total, title: `${plural(total, 'problem')} ${where}`, noun: `${total === 1 ? 'problem' : 'problems'} ${where}` };
}

// ---------------------------------------------------------------------------
// Minimap

/**
 * @typedef {{ start: number, end: number, severity: 1 | 2 }} Mark
 * @typedef {{ line: number, target: number, segments: Array<[number, number]>, heading: boolean, severity: 0 | 1 | 2, marks: Mark[], count: number, errors: number, warnings: number }} MinimapRow
 */

export const MINIMAP_COLUMNS = 100;

/**
 * @param {string} text
 * @returns {Array<[number, number]>} [startColumn, length] per word, 0-based
 */
function wordSegments(text) {
  /** @type {Array<[number, number]>} */
  const out = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(text)) && m.index < MINIMAP_COLUMNS) out.push([m.index, Math.min(m[0].length, MINIMAP_COLUMNS - m.index)]);
  return out;
}

/** @param {string} text */
const isHeading = (text) => /^\s*(#{1,6}\s|(Feature|Background|Scenario( Outline)?|Rule|Examples):)/.test(text);

/**
 * Build minimap rows from source lines and lint messages. Long documents are
 * bucketed so there are at most maxRows rows; a bucket takes its worst severity.
 * @param {string[]} lines
 * @param {import('../engine.js').LintMessage[]} messages
 * @param {number} [maxRows]
 * @returns {MinimapRow[]}
 */
export function minimapRows(lines, messages, maxRows = 120) {
  const src = [...lines];
  while (src.length && !src[src.length - 1].trim()) src.pop();
  const lastMsg = messages.reduce((n, m) => Math.max(n, m.line), 0);
  while (src.length < lastMsg) src.push('');
  const n = Math.max(1, src.length);
  const bucket = Math.ceil(n / Math.max(1, maxRows));
  /** @type {Map<number, import('../engine.js').LintMessage[]>} */
  const byLine = new Map();
  for (const m of messages) {
    const list = byLine.get(m.line) || [];
    list.push(m);
    byLine.set(m.line, list);
  }
  /** @type {MinimapRow[]} */
  const rows = [];
  for (let i = 0; i < n; i += bucket) {
    const first = src.slice(i, i + bucket).findIndex((l) => l.trim());
    const text = first >= 0 ? src[i + first] : '';
    /** @type {MinimapRow} */
    const row = { line: i + 1, target: 0, segments: wordSegments(text.replace(/\t/g, '  ')), heading: isHeading(text), severity: 0, marks: [], count: 0, errors: 0, warnings: 0 };
    for (let k = i; k < Math.min(n, i + bucket); k++) {
      for (const m of byLine.get(k + 1) || []) {
        row.count++;
        if (m.severity === 2) row.errors++;
        else row.warnings++;
        if (!row.target) row.target = m.line;
        if (m.severity > row.severity) row.severity = m.severity;
        if (bucket === 1) {
          const len = (src[k] || '').length;
          const start = Math.max(0, m.column - 1);
          let end = m.endLine > m.line ? len : m.endColumn - 1;
          if (end - start < 3) end = start + 3;
          row.marks.push({ start: Math.min(start, MINIMAP_COLUMNS - 3), end: Math.min(end, MINIMAP_COLUMNS), severity: m.severity });
        } else {
          row.marks.push({ start: 0, end: MINIMAP_COLUMNS, severity: m.severity });
        }
      }
    }
    rows.push(row);
  }
  return rows;
}

/**
 * Draw minimap rows as SVG markup in absolute coordinates.
 * @param {MinimapRow[]} rows
 * @param {{ x: number, y: number, width: number, pitch: number, bar: number, gutter?: number, link?: (row: MinimapRow) => string, title?: (row: MinimapRow) => string, colors?: Partial<typeof COLORS> }} o
 */
export function minimapSvg(rows, o) {
  const c = { ...COLORS, ...(o.colors || {}) };
  const gutter = o.gutter ?? 0;
  const textW = o.width - (gutter ? gutter + 6 : 0);
  const unit = textW / MINIMAP_COLUMNS;
  const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;
  let text = '';
  let head = '';
  const marks = [];
  const ticks = [];
  rows.forEach((row, i) => {
    const top = o.y + i * o.pitch;
    const barY = r1(top + (o.pitch - o.bar) / 2);
    for (const [col, len] of row.segments) {
      const d = `M${r1(o.x + col * unit)} ${barY}h${r1(Math.max(unit * 0.8, len * unit - unit * 0.4))}v${r1(o.bar)}h${r1(-Math.max(unit * 0.8, len * unit - unit * 0.4))}z`;
      if (row.heading) head += d;
      else text += d;
    }
    if (!row.severity) return;
    // Errors are drawn last so they sit on top of warnings on the same line.
    const sorted = [...row.marks].sort((a, b) => a.severity - b.severity);
    const label = o.title ? `<title>${escapeHtml(o.title(row))}</title>` : '';
    const shapes = sorted
      .map((m) => {
        const cls = m.severity === 2 ? 'e' : 'w';
        const x = r1(o.x + m.start * unit - unit * 0.5);
        const w = r1(Math.max(unit * 3, (m.end - m.start) * unit + unit));
        return `<rect class="${cls}" x="${x}" y="${r1(top)}" width="${w}" height="${r1(o.pitch)}" fill="${m.severity === 2 ? c.error : c.warning}"/>`;
      })
      .join('');
    const href = o.link ? o.link(row) : '';
    marks.push(href ? `<a href="${escapeHtml(href)}">${label}${shapes}</a>` : label ? `<g>${label}${shapes}</g>` : shapes);
    if (gutter) {
      const cls = row.severity === 2 ? 'e' : 'w';
      ticks.push(`<rect class="${cls}" x="${r1(o.x + o.width - gutter)}" y="${r1(top)}" width="${gutter}" height="${r1(Math.max(o.pitch, 3))}" fill="${row.severity === 2 ? c.error : c.warning}"/>`);
    }
  });
  // Highlighter marks sit behind the text, as on paper.
  return [
    ...marks,
    ...ticks,
    text ? `<path class="t" d="${text}" fill="${c.text}"/>` : '',
    head ? `<path class="h" d="${head}" fill="${c.heading}"/>` : '',
  ]
    .filter(Boolean)
    .join('');
}
