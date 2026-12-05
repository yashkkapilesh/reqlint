// Markdown report (paste into a PR comment or $GITHUB_STEP_SUMMARY).

import { DOCS_BASE } from '../engine.js';
import { countLabel, summarize } from '../summary.js';
import { headline, humanRule, statList } from './design.js';
import { displayPath, escapeMd } from './util.js';

const TOP_RULES = 8;

/** @type {import('./index.js').Formatter} */
export function markdown(results, ctx) {
  const s = summarize(results);
  const h = headline(s, results);
  const out = [`## reqlint: ${escapeMd(h.title)}`, ''];
  const files = `${s.files} file${s.files === 1 ? '' : 's'}`;
  if (h.clean) {
    out.push(`${statList(s)[0].toUpperCase()}${statList(s).slice(1)} in ${files} passed every enabled rule.`, '');
  } else {
    const top = s.byRule[0];
    out.push(
      `**${countLabel(s.errorCount, s.warningCount)}** in ${statList(s)} across ${files}. The most common problem is ${escapeMd(humanRule(top.ruleName))} (${top.count}).`,
      '',
    );
    /** @param {typeof s.byRule} rows */
    const table = (rows) => {
      out.push('| Rule | Errors | Warnings |', '| --- | ---: | ---: |');
      for (const r of rows) {
        const link = r.ruleId === 'fatal' ? 'fatal' : `[${r.ruleId}](${DOCS_BASE}${r.ruleId}.md) ${r.ruleName}`;
        out.push(`| ${link} | ${r.errors} | ${r.warnings} |`);
      }
      out.push('');
    };
    table(s.byRule.slice(0, TOP_RULES));
    if (s.byRule.length > TOP_RULES) {
      out.push(`<details><summary>${s.byRule.length - TOP_RULES} more rules fired</summary>`, '');
      table(s.byRule.slice(TOP_RULES));
      out.push('</details>', '');
    }
  }
  for (const r of results) {
    if (!r.messages.length) continue;
    out.push(
      `### \`${escapeMd(displayPath(ctx.cwd, r.filePath))}\`: ${countLabel(r.errorCount, r.warningCount)}`,
      '',
      '| Line | Severity | Finding and fix | Rule |',
      '| ---: | --- | --- | --- |',
    );
    for (const m of r.messages) {
      const finding = `${escapeMd(m.message)}${m.hint ? `<br>Fix: ${escapeMd(m.hint)}` : ''}`;
      const rule = m.ruleId ? `[${m.ruleId}](${DOCS_BASE}${m.ruleId}.md) ${escapeMd(m.ruleName)}` : 'fatal';
      out.push(`| ${m.line}:${m.column} | ${m.severity === 2 ? 'Error' : 'Warning'} | ${finding} | ${rule} |`);
    }
    out.push('');
  }
  out.push(
    `<sub>**reqlint** ${escapeMd(ctx.version)}, part of the PM tools family: [github.com/yashkkapilesh/reqlint](https://github.com/yashkkapilesh/reqlint). Deterministic rules run locally; no text left this machine.</sub>`,
    '',
  );
  return out.join('\n');
}
