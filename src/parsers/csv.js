// CSV parser for Jira / Linear / Azure DevOps exports.

import { DocumentBuilder } from './builder.js';
import { processLines } from './markdown.js';
import { makeRun } from '../text.js';

/**
 * @typedef {{ value: string, line: number, column: number }} Cell
 * @typedef {import('./builder.js').ParseOptions} ParseOptions
 */

/** Default header names (case-insensitive) for each logical column. */
export const DEFAULT_CSV_COLUMNS = {
  id: ['Issue key', 'Key', 'ID', 'Issue ID', 'Identifier', 'Work Item ID'],
  type: ['Issue Type', 'Type', 'Work Item Type'],
  summary: ['Summary', 'Title', 'Name'],
  description: ['Description', 'Body', 'Details'],
  acceptanceCriteria: [
    'Acceptance Criteria',
    'Acceptance criteria',
    'AC',
    'Custom field (Acceptance Criteria)',
    'Custom field (Acceptance criteria)',
    'Microsoft.VSTS.Common.AcceptanceCriteria',
  ],
};

/**
 * RFC 4180 CSV parser that records the source position of every cell.
 * @param {string} source
 * @returns {Cell[][]}
 */
export function parseCsvRows(source) {
  /** @type {Cell[][]} */
  const rows = [];
  /** @type {Cell[]} */
  let row = [];
  let i = 0;
  let line = 1;
  let col = 1;
  const n = source.length;
  if (source.charCodeAt(0) === 0xfeff) {
    i = 1;
  }
  while (i < n) {
    let value = '';
    let startLine = line;
    let startCol = col;
    if (source[i] === '"') {
      i++;
      col++;
      startLine = line;
      startCol = col;
      while (i < n) {
        const ch = source[i];
        if (ch === '"') {
          if (source[i + 1] === '"') {
            value += '"';
            i += 2;
            col += 2;
            continue;
          }
          i++;
          col++;
          break;
        }
        if (ch === '\n') {
          line++;
          col = 1;
        } else if (ch !== '\r') {
          col++;
        }
        if (ch !== '\r') value += ch;
        i++;
      }
      while (i < n && source[i] !== ',' && source[i] !== '\n' && source[i] !== '\r') {
        i++;
        col++;
      }
    } else {
      while (i < n && source[i] !== ',' && source[i] !== '\n' && source[i] !== '\r') {
        value += source[i];
        i++;
        col++;
      }
    }
    row.push({ value, line: startLine, column: startCol });
    if (source[i] === ',') {
      i++;
      col++;
      if (i >= n) row.push({ value: '', line, column: col });
      continue;
    }
    if (source[i] === '\r') i++;
    if (source[i] === '\n') {
      i++;
    }
    line++;
    col = 1;
    if (row.some((c) => c.value.trim() !== '')) rows.push(row);
    row = [];
  }
  if (row.length && row.some((c) => c.value.trim() !== '')) rows.push(row);
  return rows;
}

/**
 * Split a cell into positioned source lines.
 * @param {Cell} cell
 */
function cellLines(cell) {
  return cell.value.split('\n').map((text, k) => ({ text, line: cell.line + k, column: k === 0 ? cell.column : 1 }));
}

/**
 * @param {string[]} header
 * @param {string[]} names
 */
function findColumn(header, names) {
  const lower = header.map((h) => h.trim().toLowerCase());
  for (const name of names) {
    const idx = lower.indexOf(name.toLowerCase());
    if (idx !== -1) return idx;
  }
  return -1;
}

/**
 * Parse a CSV export into a lint document.
 * @param {string} path
 * @param {string} source
 * @param {ParseOptions} options
 */
export function parseCsv(path, source, options) {
  const b = new DocumentBuilder(path, 'csv', source, options);
  b.forceSection = true;
  b.doc.lines.forEach((text, i) => b.prose(i + 1, text));
  const rows = parseCsvRows(source);
  if (rows.length === 0) return b.finish();
  const header = rows[0].map((c) => c.value);
  /** @type {Record<string, string[]>} */
  const cols = { ...DEFAULT_CSV_COLUMNS, ...(options.csv || {}) };
  const idx = {
    id: findColumn(header, cols.id),
    type: findColumn(header, cols.type),
    summary: findColumn(header, cols.summary),
    description: findColumn(header, cols.description),
    ac: findColumn(header, cols.acceptanceCriteria),
  };
  if (idx.summary === -1 && idx.description === -1) {
    b.doc.fatal = `CSV has no summary/description column (looked for: ${[...cols.summary, ...cols.description].join(', ')}). Configure "csv" in .reqlintrc.json.`;
    return b.finish();
  }
  for (const row of rows.slice(1)) {
    /** @param {number} k */
    const cell = (k) => (k >= 0 && row[k] ? row[k] : null);
    const idCell = cell(idx.id);
    const id = idCell && idCell.value.trim() ? idCell.value.trim() : undefined;
    const summary = cell(idx.summary);
    const desc = cell(idx.description);
    const acCell = cell(idx.ac);
    const type = cell(idx.type)?.value || '';
    b.contextId = id;
    if (id && idCell) b.define({ id, line: idCell.line, column: idCell.column });
    const anchor = summary || desc || idCell || row[0];
    const all = `${summary?.value || ''}\n${desc?.value || ''}`;
    const isStory = /story/i.test(type) || /\bas\s+an?\s+\w/i.test(all);
    if (isStory) {
      b.startStory({ title: summary?.value || id || 'story', id, level: 0, line: anchor.line, column: anchor.column });
    }
    if (summary && summary.value.trim()) {
      const run = makeRun([{ text: summary.value.replace(/\n/g, ' '), line: summary.line, column: summary.column }]);
      if (/^\s*as\s+an?\s+\w/i.test(summary.value) && b.story) {
        const unit = b.addUnit('story', run, { allowDefine: false });
        if (unit) b.story.statement = unit;
      } else {
        b.addUnit('title', run, { allowDefine: false });
      }
    }
    if (desc && desc.value.trim()) processLines(cellLines(desc), b, {});
    if (acCell && acCell.value.trim()) {
      b.acLabel();
      processLines(cellLines(acCell), b, { forceAc: true, lineItems: true });
    }
    b.endStory();
    b.contextId = undefined;
  }
  return b.finish();
}
