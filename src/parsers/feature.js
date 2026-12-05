// Gherkin (.feature) parser, also used for ```gherkin fences inside Markdown.

import { DocumentBuilder } from './builder.js';
import { makeRun } from '../text.js';

/**
 * @typedef {import('./markdown.js').SourceLine} SourceLine
 * @typedef {import('./builder.js').ParseOptions} ParseOptions
 */

const STEP_RE = /^(\s*)(Given|When|Then|And|But|\*)\s+(.*)$/;
const BLOCK_RE = /^(\s*)(Feature|Rule|Background|Scenario Outline|Scenario Template|Scenario|Example|Examples|Scenarios)\s*:\s*(.*)$/;

/**
 * Feed Gherkin lines into a builder.
 * @param {SourceLine[]} lines
 * @param {DocumentBuilder} b
 */
export function parseGherkinLines(lines, b) {
  let inDocString = false;
  /** @type {'none'|'feature'|'scenario'|'examples'} */
  let mode = 'none';
  /** @type {import('../text.js').Segment[]} */
  let description = [];
  /** @type {{ line: number, column: number, title: string } | null} */
  let feature = null;

  const flushDescription = () => {
    if (feature && description.length) {
      const run = makeRun(description);
      if (/\bas\s+an?\s+\w/i.test(run.text)) {
        b.startStory({ title: feature.title, level: 0, line: feature.line, column: feature.column });
        const unit = b.addUnit('story', run);
        if (unit && b.story) b.story.statement = unit;
      } else {
        b.block(description, { list: false });
      }
    }
    description = [];
  };

  for (const { text, line, column } of lines) {
    const trimmed = text.trim();
    if (/^("""|```)/.test(trimmed)) {
      inDocString = !inDocString;
      continue;
    }
    if (inDocString || !trimmed || trimmed.startsWith('#') || trimmed.startsWith('@')) continue;
    if (trimmed.startsWith('|')) continue; // data tables / examples
    const bm = text.match(BLOCK_RE);
    if (bm) {
      const col = column + bm[1].length;
      const kw = bm[2];
      if (kw === 'Feature') {
        flushDescription();
        feature = { line, column: col, title: bm[3] };
        mode = 'feature';
      } else if (kw === 'Rule') {
        flushDescription();
        mode = 'feature';
      } else if (/^Example(s)?$|^Scenarios$/.test(kw) && kw !== 'Example') {
        mode = 'examples';
      } else {
        if (mode === 'feature') flushDescription();
        mode = 'scenario';
        b.startScenario(kw, bm[3], line, col, kw === 'Background');
      }
      continue;
    }
    const sm = text.match(STEP_RE);
    if (sm && mode !== 'feature') {
      const col = column + sm[1].length;
      const keyword = sm[2] === '*' ? 'And' : sm[2];
      if (!b.scenario) b.startScenario('Scenario', '(implicit)', line, col);
      b.step(keyword, makeRun([{ text: text.slice(sm[1].length), line, column: col }]));
      continue;
    }
    if (mode === 'feature') {
      const start = text.search(/\S/);
      description.push({ text: text.slice(start), line, column: column + start });
    }
  }
  flushDescription();
}

/**
 * Parse a .feature file.
 * @param {string} path
 * @param {string} source
 * @param {ParseOptions} options
 */
export function parseFeature(path, source, options) {
  const b = new DocumentBuilder(path, 'feature', source, options);
  const lines = source.split(/\r?\n/).map((text, i) => ({ text, line: i + 1, column: 1 }));
  for (const l of lines) if (!l.text.trim().startsWith('#')) b.prose(l.line, l.text);
  parseGherkinLines(lines, b);
  return b.finish();
}
