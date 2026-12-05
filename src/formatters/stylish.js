// ESLint-style human output: one aligned block per file, wrapped to 80 columns,
// colour only for severities (and green for a clean run). Respects NO_COLOR via ctx.color.

import { countLabel, summarize } from '../summary.js';
import { suggestRewrite } from '../suggest.js';
import { statList } from './design.js';
import { displayPath } from './util.js';

export const WIDTH = 80;

/**
 * @param {boolean} on
 */
function palette(on) {
  /** @param {string} open @param {string} close */
  const wrap = (open, close) => (/** @type {string} */ s) => (on && s ? `\u001b[${open}m${s}\u001b[${close}m` : s);
  return {
    red: wrap('31', '39'),
    yellow: wrap('33', '39'),
    green: wrap('32', '39'),
    dim: wrap('2', '22'),
    bold: wrap('1', '22'),
    underline: wrap('4', '24'),
  };
}

/**
 * Word-wrap plain text to a width; words longer than the width are split.
 * @param {string} text
 * @param {number} width
 * @returns {string[]}
 */
export function wrapText(text, width) {
  /** @type {string[]} */
  const lines = [];
  let cur = '';
  for (let word of String(text).split(/\s+/).filter(Boolean)) {
    while (word.length > width) {
      if (cur) {
        lines.push(cur);
        cur = '';
      }
      lines.push(word.slice(0, width));
      word = word.slice(width);
    }
    if (!cur) cur = word;
    else if (cur.length + 1 + word.length <= width) cur += ` ${word}`;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur || !lines.length) lines.push(cur);
  return lines;
}

/**
 * Aligned rows for a list of messages:
 *   "  12:32  error    "fast" has no measurable bound            REQ004"
 *   "                  Replace "fast": state a bound (e.g. ...)."   (hint, when hints is on)
 * @param {import('../engine.js').LintMessage[]} messages
 * @param {{ color?: boolean, hints?: boolean, posWidth?: number, ruleWidth?: number, width?: number }} [o]
 * @returns {string[]}
 */
export function formatRows(messages, o = {}) {
  const c = palette(!!o.color);
  const width = o.width ?? WIDTH;
  const posW = o.posWidth ?? Math.max(...messages.map((m) => `${m.line}:${m.column}`.length), 3);
  const ruleW = o.ruleWidth ?? Math.max(...messages.map((m) => (m.ruleId || 'fatal').length), 6);
  const lead = 2 + posW + 2 + 7 + 2;
  const msgW = Math.max(24, width - lead - 2 - ruleW);
  const pad = ' '.repeat(lead);
  const out = [];
  for (const m of messages) {
    const pos = `${m.line}:${m.column}`.padEnd(posW);
    const sev = m.severity === 2 ? c.red('error  ') : c.yellow('warning');
    const rule = c.dim((m.ruleId || 'fatal').padEnd(ruleW).trimEnd());
    const lines = wrapText(m.message, msgW);
    out.push(`  ${c.dim(pos)}  ${sev}  ${lines[0].padEnd(msgW)}  ${rule}`.trimEnd());
    for (const more of lines.slice(1)) out.push(`${pad}${more}`);
    if (o.hints && m.hint) {
      wrapText(m.hint, width - lead).forEach((h, i) => out.push(`  ${' '.repeat(posW)}  ${i ? '       ' : c.dim('hint   ')}  ${c.dim(h)}`));
    }
  }
  return out;
}

/** @type {import('./index.js').Formatter} */
export function stylish(results, ctx) {
  const c = palette(!!ctx.color);
  const s = summarize(results);
  const all = results.flatMap((r) => r.messages);
  const posWidth = Math.max(3, ...all.map((m) => `${m.line}:${m.column}`.length));
  const ruleWidth = Math.max(6, ...all.map((m) => (m.ruleId || 'fatal').length));
  const out = [];
  for (const r of results) {
    if (!r.messages.length) continue;
    const path = displayPath(ctx.cwd, r.filePath);
    const counts = countLabel(r.errorCount, r.warningCount);
    const gap = Math.max(2, WIDTH - path.length - counts.length);
    out.push('', `${c.underline(path)}${' '.repeat(gap)}${c.dim(counts)}`);
    out.push(...formatRows(r.messages, { color: ctx.color, hints: ctx.fixSuggestions, posWidth, ruleWidth }));
    if (ctx.fixSuggestions) {
      const lines = ctx.sources.get(r.filePath);
      const rewrites = lines ? suggestRewrite(lines, r.messages) : [];
      if (rewrites.length) {
        out.push('', `  ${c.bold('Draft rewrites')} ${c.dim('(deterministic, review before applying)')}`);
        const lw = Math.max(...rewrites.map((rw) => String(rw.line).length));
        const indent = 2 + 5 + lw + 2;
        for (const rw of rewrites) {
          const label = `line ${String(rw.line).padStart(lw)}`;
          wrapText(rw.before, WIDTH - indent - 2).forEach((t, i) => out.push(`  ${i ? ' '.repeat(label.length) : c.dim(label)}  ${i ? '  ' : c.red('- ')}${t}`));
          wrapText(rw.after, WIDTH - indent - 2).forEach((t, i) => out.push(`  ${' '.repeat(label.length)}  ${i ? '  ' : c.green('+ ')}${t}`));
        }
      }
    }
  }
  out.push('');
  const total = s.errorCount + s.warningCount;
  const files = `${results.length} file${results.length === 1 ? '' : 's'}`;
  if (total === 0) {
    out.push(`${c.green('✔')} ${c.bold(`0 errors, 0 warnings in ${files}`)}`);
    wrapText(`${statList(s)} passed every enabled rule.`, WIDTH - 2).forEach((l) => out.push(c.dim(`  ${l}`)));
  } else {
    const where = results.length === 1 ? '' : s.filesWithProblems === results.length ? ` in ${files}` : ` in ${s.filesWithProblems} of ${files}`;
    const mark = s.errorCount ? c.red('✖') : c.yellow('✖');
    out.push(`${mark} ${c.bold(`${total} problem${total === 1 ? '' : 's'} (${countLabel(s.errorCount, s.warningCount)})${where}`)}`);
    const top = s.byRule.slice(0, 5);
    const nw = Math.max(...top.map((t) => String(t.count).length));
    out.push('', `  Most common`);
    for (const t of top) out.push(`  ${String(t.count).padStart(nw + 2)}  ${c.dim(t.ruleId.padEnd(ruleWidth))}  ${t.ruleName}`);
    if (!ctx.fixSuggestions) out.push('', c.dim('  Run with --fix-suggestions for hints and draft rewrites.'));
  }
  return `${out.join('\n')}\n`;
}
