// GitHub Actions workflow commands (annotations on the PR diff and the run summary).

import { countLabel } from '../summary.js';
import { displayPath } from './util.js';

/** @param {string} s */
const escData = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
/** @param {string} s */
const escProp = (s) => escData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

/** @type {import('./index.js').Formatter} */
export function github(results, ctx) {
  const lines = [];
  let e = 0;
  let w = 0;
  for (const r of results) {
    e += r.errorCount;
    w += r.warningCount;
    const file = escProp(displayPath(ctx.cwd, r.filePath));
    for (const m of r.messages) {
      const kind = m.severity === 2 ? 'error' : 'warning';
      const title = escProp(m.ruleId ? `${m.ruleId} ${m.ruleName}` : 'reqlint');
      const body = escData(m.hint ? `${m.message}. ${m.hint}` : m.message);
      lines.push(`::${kind} file=${file},line=${m.line},col=${m.column},endLine=${m.endLine},endColumn=${m.endColumn},title=${title}::${body}`);
    }
  }
  lines.push(`::notice title=reqlint::${escData(`reqlint: ${countLabel(e, w)} in ${results.length} file(s)`)}`);
  return `${lines.join('\n')}\n`;
}
