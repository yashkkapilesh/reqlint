// Text helpers shared by parsers and rules. Pure functions, no I/O.

/**
 * @typedef {{ offset: number, line: number, column: number }} Anchor
 * A TextRun is a piece of text assembled from one or more source segments,
 * with anchors that map character offsets back to 1-based line/column.
 * @typedef {{ text: string, anchors: Anchor[] }} TextRun
 * @typedef {{ text: string, line: number, column: number }} Segment
 */

/**
 * Build a run from source segments. Segments are joined with a single space.
 * @param {Segment[]} segments
 * @returns {TextRun}
 */
export function makeRun(segments) {
  let text = '';
  /** @type {Anchor[]} */
  const anchors = [];
  segments.forEach((seg, i) => {
    if (i > 0) text += ' ';
    anchors.push({ offset: text.length, line: seg.line, column: seg.column });
    text += seg.text;
  });
  return { text, anchors };
}

/**
 * Map an offset inside a run to a source position.
 * @param {TextRun} run
 * @param {number} offset
 * @returns {{ line: number, column: number }}
 */
export function locate(run, offset) {
  let a = run.anchors[0] || { offset: 0, line: 1, column: 1 };
  for (const anchor of run.anchors) {
    if (anchor.offset <= offset) a = anchor;
    else break;
  }
  return { line: a.line, column: a.column + Math.max(0, offset - a.offset) };
}

/** @param {string} s */
export function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Compile a case-insensitive whole-word matcher for a list of terms.
 * Hyphens and spaces inside terms are interchangeable ("user-friendly" ~ "user friendly").
 * @param {string[]} terms
 * @returns {RegExp | null}
 */
export function termsRegExp(terms) {
  const cleaned = [...new Set(terms.map((t) => t.trim().toLowerCase()).filter(Boolean))];
  if (cleaned.length === 0) return null;
  cleaned.sort((a, b) => b.length - a.length);
  const parts = cleaned.map((t) =>
    t
      .split(/[\s-]+/)
      .map((p) => escapeRegExp(p))
      .join('[\\s-]+'),
  );
  return new RegExp(`(?<![\\w-])(?:${parts.join('|')})(?![\\w-])`, 'gi');
}

/**
 * @typedef {{ index: number, length: number, match: string, term: string }} TermHit
 */

/**
 * Find all occurrences of terms in text.
 * @param {string} text
 * @param {string[]} terms
 * @returns {TermHit[]}
 */
export function findTerms(text, terms) {
  const re = termsRegExp(terms);
  if (!re) return [];
  /** @type {TermHit[]} */
  const hits = [];
  for (const m of text.matchAll(re)) {
    hits.push({
      index: m.index ?? 0,
      length: m[0].length,
      match: m[0],
      term: m[0].toLowerCase().replace(/[\s-]+/g, (sep) => (sep.includes('-') ? '-' : ' ')),
    });
  }
  return hits;
}

/**
 * Look a hit's term up in a hint map tolerant to hyphen/space differences.
 * @param {Record<string, string>} map
 * @param {string} term
 * @returns {string | undefined}
 */
export function lookupHint(map, term) {
  const key = term.toLowerCase();
  if (map[key]) return map[key];
  const alt = key.replace(/[\s-]+/g, ' ');
  for (const [k, v] of Object.entries(map)) {
    if (k.replace(/[\s-]+/g, ' ') === alt) return v;
  }
  return undefined;
}

/** Collapse whitespace for display. @param {string} s */
export function squash(s) {
  return s.replace(/\s+/g, ' ').trim();
}

/** @param {string} s */
export function wordCount(s) {
  const words = s.match(/[A-Za-z0-9][A-Za-z0-9'’\-/]*/g);
  return words ? words.length : 0;
}

/**
 * Replace a span with spaces so offsets stay stable (used to blank out IDs, code, markup).
 * @param {string} s
 * @param {RegExp} re global regexp
 */
export function blank(s, re) {
  return s.replace(re, (m) => ' '.repeat(m.length));
}

const ABBREVIATIONS = new Set([
  'e.g', 'i.e', 'etc', 'vs', 'mr', 'mrs', 'ms', 'dr', 'no', 'fig', 'approx', 'min', 'max', 'sec', 'cf', 'al', 'inc', 'ltd', 'st',
]);

/**
 * Split text into sentence spans. Conservative: only splits on . ! ? followed by
 * whitespace and an uppercase letter, quote, bracket or digit; skips common abbreviations.
 * @param {string} text
 * @returns {{ start: number, end: number }[]}
 */
export function splitSentences(text) {
  /** @type {{ start: number, end: number }[]} */
  const spans = [];
  let start = 0;
  const re = /[.!?]+(?=\s+["'(\[*_`]*[A-Z0-9])/g;
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0;
    const before = text.slice(start, idx);
    const lastWord = (before.match(/([A-Za-z.]+)$/) || [''])[0].toLowerCase().replace(/^\.+/, '');
    if (m[0] === '.' && ABBREVIATIONS.has(lastWord)) continue;
    if (m[0] === '.' && /\b[A-Z]$/.test(before)) continue; // initials like "J. Smith"
    const end = idx + m[0].length;
    spans.push({ start, end });
    start = end;
  }
  if (start < text.length) spans.push({ start, end: text.length });
  return spans
    .map(({ start: s, end: e }) => {
      while (s < e && /\s/.test(text[s])) s++;
      while (e > s && /\s/.test(text[e - 1])) e--;
      return { start: s, end: e };
    })
    .filter((sp) => sp.end > sp.start);
}

/**
 * Slugify a heading the way GitHub does (approximately).
 * @param {string} heading
 */
export function slugify(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

/** Strong (mandatory) modal verbs. */
export const STRONG_MODAL_RE = /\b(shall|must|is required to|are required to)\b/gi;
/** Any normative modal used to detect requirement-like sentences. */
export const ANY_MODAL_RE = /\b(shall|must|should|will|may|could|might|is required to|are required to)\b/i;

/**
 * Slice a run, keeping its source mapping.
 * @param {TextRun} run
 * @param {number} start
 * @param {number} end
 * @returns {TextRun}
 */
export function sliceRun(run, start, end) {
  const first = locate(run, start);
  /** @type {Anchor[]} */
  const anchors = [{ offset: 0, line: first.line, column: first.column }];
  for (const a of run.anchors) {
    if (a.offset > start && a.offset < end) anchors.push({ offset: a.offset - start, line: a.line, column: a.column });
  }
  return { text: run.text.slice(start, end), anchors };
}

/**
 * Trim a run (keeps mapping).
 * @param {TextRun} run
 * @returns {TextRun}
 */
export function trimRun(run) {
  let s = 0;
  let e = run.text.length;
  while (s < e && /\s/.test(run.text[s])) s++;
  while (e > s && /\s/.test(run.text[e - 1])) e--;
  return sliceRun(run, s, e);
}
