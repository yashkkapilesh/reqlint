// Markdown / plain-text parser. Line-oriented and forgiving: it does not try to be a
// full CommonMark implementation, only to find requirement-bearing prose reliably.

import { DocumentBuilder } from './builder.js';
import { parseGherkinLines } from './feature.js';
import { makeRun } from '../text.js';

/**
 * @typedef {{ text: string, line: number, column: number }} SourceLine
 * @typedef {import('./builder.js').ParseOptions} ParseOptions
 */

const HTML_TAGS = /<\/?(?:br|b|i|em|strong|span|div|p|sup|sub|u|a|code|kbd|img|small|mark|details|summary)\b[^>]*>/gi;

/**
 * Replace inline markdown syntax with spaces so text offsets keep matching the source.
 * @param {string} s
 */
export function normalizeInline(s) {
  const sp = (/** @type {string} */ m) => ' '.repeat(m.length);
  return s
    .replace(/!?\[([^\]]*)\]\(([^)]*)\)/g, (m, text) => ` ${text}${' '.repeat(m.length - text.length - 1)}`)
    .replace(HTML_TAGS, sp)
    .replace(/(\*\*|__|~~)/g, sp)
    .replace(/(?<![\w*])[*_](?=\S)|(?<=\S)[*_](?![\w*])/g, ' ')
    .replace(/`/g, ' ');
}

const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/;
const HEADING_RE = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const FENCE_RE = /^\s*(```+|~~~+)\s*([\w-]*)/;
const TABLE_RE = /^\s*\|.*\|\s*$/;
const TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const AC_LABEL_RE = /^\s*(?:[*_]{1,2})?\s*(acceptance\s+criteria|acceptance\s+tests?|ac)\s*(?:[*_]{1,2})?\s*:\s*(?:[*_]{1,2})?\s*(.*)$/i;
const OTHER_LABEL_RE =
  /^\s*(?:(?:\*\*|__)[^*_]{1,40}?:?(?:\*\*|__):?|(?:notes?|rationale|description|context|background|assumptions?|dependencies|out of scope|risks?|open questions?)\s*:)/i;
const GHERKIN_LINE_RE = /^\s*(?:[-*+]\s+)?[*_]*(Given|When|Then|And|But|Scenario(?: Outline)?|Background|Example)\b/;

/**
 * Blank out HTML comments (keeping line lengths) so they are never linted.
 * @param {string[]} lines
 */
function blankComments(lines) {
  let inComment = false;
  return lines.map((line) => {
    let out = '';
    let i = 0;
    while (i < line.length) {
      if (!inComment && line.startsWith('<!--', i)) {
        inComment = true;
        out += '    ';
        i += 4;
      } else if (inComment && line.startsWith('-->', i)) {
        inComment = false;
        out += '   ';
        i += 3;
      } else {
        out += inComment ? ' ' : line[i];
        i++;
      }
    }
    return out;
  });
}

/**
 * Process markdown-ish lines into the builder.
 * @param {SourceLine[]} lines
 * @param {DocumentBuilder} b
 * @param {{ plainText?: boolean, forceAc?: boolean, lineItems?: boolean }} [opts]
 */
export function processLines(lines, b, opts = {}) {
  /** @type {import('../text.js').Segment[]} */
  let para = [];
  /** @type {import('../text.js').Segment[]} */
  let item = [];
  /** @type {{ lines: SourceLine[], marker: string, gherkin: boolean } | null} */
  let fence = null;

  const flush = () => {
    if (item.length) b.block(item, { list: true, forceAc: opts.forceAc });
    if (para.length) b.block(para, { list: false, forceAc: opts.forceAc });
    item = [];
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const { text: raw, line, column } = lines[i];
    if (fence) {
      if (raw.trim().startsWith(fence.marker)) {
        if (fence.gherkin) parseGherkinLines(fence.lines, b);
        fence = null;
      } else if (fence.gherkin) {
        fence.lines.push({ text: raw, line, column });
      }
      continue;
    }
    const fm = raw.match(FENCE_RE);
    if (fm) {
      flush();
      fence = { lines: [], marker: fm[1], gherkin: /^(gherkin|feature|cucumber)$/i.test(fm[2]) };
      continue;
    }
    b.prose(line, raw);
    if (!raw.trim()) {
      flush();
      continue;
    }
    const hm = opts.plainText ? null : raw.match(HEADING_RE);
    if (hm) {
      flush();
      const start = raw.indexOf(hm[2]);
      b.heading(hm[1].length, makeRun([{ text: normalizeInline(hm[2]), line, column: column + start }]));
      continue;
    }
    if (opts.plainText) {
      const th = raw.match(/^(\d+(?:\.\d+)*)\.?\s+([A-Z][^.:;!?]{0,70})$/);
      if (th && th[2].split(/\s+/).length <= 8 && !/\b(shall|must|should|will)\b/i.test(th[2])) {
        flush();
        b.heading(th[1].split('.').length, makeRun([{ text: raw.trim(), line, column: column + raw.search(/\S/) }]));
        continue;
      }
    }
    // Setext headings.
    if (!opts.plainText && para.length === 1 && !item.length && /^\s*(=+|-+)\s*$/.test(raw)) {
      const level = raw.trim().startsWith('=') ? 1 : 2;
      const seg = para[0];
      para = [];
      b.heading(level, makeRun([seg]));
      continue;
    }
    if (TABLE_RE.test(raw)) {
      flush();
      if (TABLE_SEP_RE.test(raw)) continue;
      const next = lines[i + 1];
      if (next && TABLE_SEP_RE.test(next.text)) continue; // header row
      /** @type {import('../text.js').Segment[]} */
      const cells = [];
      const norm = normalizeInline(raw);
      let pos = norm.indexOf('|') + 1;
      while (pos < norm.length) {
        let end = norm.indexOf('|', pos);
        if (end === -1) end = norm.length;
        const cellRaw = norm.slice(pos, end);
        const lead = cellRaw.length - cellRaw.trimStart().length;
        if (cellRaw.trim()) cells.push({ text: cellRaw.trim(), line, column: column + pos + lead });
        pos = end + 1;
      }
      b.tableRow(cells);
      continue;
    }
    const ac = raw.match(AC_LABEL_RE);
    if (ac) {
      flush();
      b.acLabel();
      if (ac[2].trim()) {
        const start = raw.lastIndexOf(ac[2]);
        para.push({ text: normalizeInline(ac[2]), line, column: column + start });
      }
      continue;
    }
    const lm = raw.match(LIST_RE);
    if (lm) {
      flush();
      const content = raw.slice(lm[0].length);
      item.push({ text: normalizeInline(content), line, column: column + lm[0].length });
      if (opts.lineItems) flush();
      continue;
    }
    if (OTHER_LABEL_RE.test(raw)) {
      flush();
      if (b.ac && b.ac.level === Number.POSITIVE_INFINITY) b.ac = null;
    }
    if (GHERKIN_LINE_RE.test(raw) && (b.story || b.scenario || opts.forceAc)) {
      flush();
      const start = raw.search(/\S/);
      b.block([{ text: normalizeInline(raw.slice(start)), line, column: column + start }], { list: false, forceAc: opts.forceAc });
      continue;
    }
    const start = raw.search(/\S/);
    const seg = { text: normalizeInline(raw.slice(start)), line, column: column + start };
    if (item.length && (/^\s{2,}/.test(raw) || !para.length)) item.push(seg);
    else para.push(seg);
    if (opts.lineItems) flush();
  }
  flush();
}

/**
 * Parse a Markdown or plain-text document.
 * @param {string} path
 * @param {string} source
 * @param {ParseOptions} options
 * @param {'markdown'|'text'} [format]
 */
export function parseMarkdown(path, source, options, format = 'markdown') {
  const b = new DocumentBuilder(path, format, source, options);
  let lines = source.split(/\r?\n/);
  lines = blankComments(lines);
  let startIdx = 0;
  if (format === 'markdown' && lines[0] && /^---\s*$/.test(lines[0])) {
    const end = lines.findIndex((l, i) => i > 0 && /^(---|\.\.\.)\s*$/.test(l));
    if (end > 0) startIdx = end + 1;
  }
  /** @type {SourceLine[]} */
  const src = [];
  for (let i = startIdx; i < lines.length; i++) src.push({ text: lines[i], line: i + 1, column: 1 });
  processLines(src, b, { plainText: format === 'text' });
  if (format === 'markdown') {
    for (const p of b.doc.prose) {
      for (const m of p.text.matchAll(/\]\(#([^)\s]+)\)/g)) {
        b.doc.references.push({ kind: 'anchor', target: m[1], line: p.line, column: (m.index ?? 0) + 3, length: m[1].length });
      }
    }
  }
  return b.finish();
}
