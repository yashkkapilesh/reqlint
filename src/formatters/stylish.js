// ESLint-style human output.

import { countLabel } from '../summary.js';
import { suggestRewrite } from '../suggest.js';
import { displayPath } from './util.js';

/**
 * @param {boolean} on
 */
function palette(on) {
  /** @param {string} code */
  const wrap = (code) => (/** @type {string} */ s) => (on ? `\u001b[${code}m${s}\u001b[0m` : s);
  return { red: wrap('31'), yellow: wrap('33'), dim: wrap('2'), bold: wrap('1'), underline: wrap('4'), green: wrap('32'), cyan: wrap('36') };
}

/** @type {import('./index.js').Formatter} */
export function stylish(results, ctx) {
  const c = palette(!!ctx.color);
  const out = [];
  let errors = 0;
  let warnings = 0;
  for (const r of results) {
    errors += r.errorCount;
    warnings += r.warningCount;
    if (!r.messages.length) continue;
    out.push('', c.underline(displayPath(ctx.cwd, r.filePath)));
    const rows = r.messages.map((m) => [
      `${m.line}:${m.column}`,
      m.severity === 2 ? c.red('error') : c.yellow('warning'),
      m.message,
      c.dim(m.ruleId ? `${m.ruleId} ${m.ruleName}` : ''),
      m,
    ]);
    const w0 = Math.max(...rows.map((x) => String(x[0]).length));
    const w2 = Math.min(90, Math.max(...rows.map((x) => String(x[2]).length)));
    for (const [pos, sev, msg, rule, m] of rows) {
      const sevPad = String(sev).padEnd(ctx.color ? 16 : 7);
      out.push(`  ${c.dim(String(pos).padEnd(w0))}  ${sevPad}  ${String(msg).padEnd(w2)}  ${rule}`);
      if (ctx.fixSuggestions && /** @type {any} */ (m).hint) out.push(`  ${' '.repeat(w0)}  ${c.cyan('hint')}     ${/** @type {any} */ (m).hint}`);
    }
    if (ctx.fixSuggestions) {
      const lines = ctx.sources.get(r.filePath);
      const rewrites = lines ? suggestRewrite(lines, r.messages) : [];
      if (rewrites.length) {
        out.push('', `  ${c.bold('Draft rewrites (deterministic, review before applying):')}`);
        for (const rw of rewrites) {
          out.push(`  ${c.dim(`line ${rw.line}`)} ${c.red('- ')}${rw.before}`);
          out.push(`  ${' '.repeat(`line ${rw.line}`.length)} ${c.green('+ ')}${rw.after}`);
        }
      }
    }
  }
  const total = errors + warnings;
  out.push('');
  if (total === 0) {
    out.push(c.green(`✔ reqlint: 0 errors, 0 warnings across ${results.length} file${results.length === 1 ? '' : 's'}`));
  } else {
    const line = `✖ ${total} problem${total === 1 ? '' : 's'} (${countLabel(errors, warnings)})`;
    out.push(errors ? c.red(c.bold(line)) : c.yellow(c.bold(line)));
    if (!ctx.fixSuggestions) out.push(c.dim('  Run with --fix-suggestions for rewrite hints.'));
  }
  return `${out.join('\n')}\n`;
}
