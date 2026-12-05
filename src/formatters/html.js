// Self-contained HTML report with a strict Content-Security-Policy (no scripts).

import { DOCS_BASE } from '../engine.js';
import { countLabel, summarize } from '../summary.js';
import { suggestRewrite } from '../suggest.js';
import { displayPath, escapeHtml } from './util.js';

/** @type {import('./index.js').Formatter} */
export function html(results, ctx) {
  const s = summarize(results);
  const ok = !s.errorCount && !s.warningCount;
  const max = Math.max(1, ...s.byRule.map((r) => r.count));
  const ruleRows = s.byRule
    .map(
      (r) => `<tr><td>${r.ruleId === 'fatal' ? 'fatal' : `<a href="${DOCS_BASE}${escapeHtml(r.ruleId)}.md">${escapeHtml(r.ruleId)} ${escapeHtml(r.ruleName)}</a>`}</td>
<td class="num">${r.errors}</td><td class="num">${r.warnings}</td>
<td><span class="bar ${r.errors ? 'e' : 'w'}" style="width:${Math.round((r.count / max) * 100)}%"></span></td></tr>`,
    )
    .join('\n');
  const files = results
    .map((r) => {
      const lines = ctx.sources.get(r.filePath) || [];
      const rows = r.messages
        .map((m) => {
          const src = (lines[m.line - 1] || '').trim();
          return `<tr>
<td class="num">${m.line}:${m.column}</td>
<td><span class="pill ${m.severity === 2 ? 'e' : 'w'}">${m.severity === 2 ? 'error' : 'warning'}</span></td>
<td>${m.ruleId ? `<a href="${DOCS_BASE}${escapeHtml(m.ruleId)}.md">${escapeHtml(m.ruleId)}</a><br><small>${escapeHtml(m.ruleName)}</small>` : 'fatal'}</td>
<td>${escapeHtml(m.message)}${src ? `<pre>${escapeHtml(src.slice(0, 300))}</pre>` : ''}${m.hint ? `<div class="hint">${escapeHtml(m.hint)}</div>` : ''}</td>
</tr>`;
        })
        .join('\n');
      const rewrites = suggestRewrite(lines, r.messages)
        .map((rw) => `<li><span class="ln">line ${rw.line}</span><del>${escapeHtml(rw.before)}</del><ins>${escapeHtml(rw.after)}</ins></li>`)
        .join('\n');
      const status = r.messages.length ? countLabel(r.errorCount, r.warningCount) : 'clean';
      return `<section class="file">
<h2>${escapeHtml(displayPath(ctx.cwd, r.filePath))} <small>${escapeHtml(status)} · ${r.stats.requirements} requirements · ${r.stats.stories} stories</small></h2>
${r.messages.length ? `<table><thead><tr><th>Line</th><th>Severity</th><th>Rule</th><th>Finding</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="ok">No problems found.</p>'}
${rewrites ? `<details><summary>Draft rewrites (deterministic)</summary><ul class="rw">${rewrites}</ul></details>` : ''}
</section>`;
    })
    .join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>reqlint report: ${escapeHtml(countLabel(s.errorCount, s.warningCount))}</title>
<style>
:root{--fg:#1f2328;--muted:#59636e;--line:#d1d9e0;--bg:#f6f8fa;--err:#d1242f;--warn:#9a6700;--ok:#1a7f37}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;color:var(--fg);background:#fff}
header{padding:28px 32px;border-bottom:1px solid var(--line);background:var(--bg)}h1{margin:0;font-size:24px}header p{margin:4px 0 0;color:var(--muted)}
main{padding:24px 32px;max-width:1200px}.tiles{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:24px}
.tile{border:1px solid var(--line);border-radius:10px;padding:12px 18px;min-width:140px}.tile b{display:block;font-size:28px}.tile.e b{color:var(--err)}.tile.w b{color:var(--warn)}.tile.ok b{color:var(--ok)}
table{border-collapse:collapse;width:100%;margin:8px 0 16px}th,td{border-bottom:1px solid var(--line);padding:8px;text-align:left;vertical-align:top}th{font-size:13px;color:var(--muted)}
.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.bar{display:inline-block;height:10px;border-radius:5px}.bar.e{background:var(--err)}.bar.w{background:#d4a72c}
.pill{font-size:12px;border-radius:10px;padding:1px 8px;color:#fff}.pill.e{background:var(--err)}.pill.w{background:var(--warn)}
pre{white-space:pre-wrap;background:var(--bg);border-radius:6px;padding:6px 8px;margin:6px 0;font-size:13px}.hint{color:var(--muted);font-size:13px}.hint:before{content:"hint: ";font-weight:600}
h2{font-size:17px;margin:28px 0 4px}h2 small{color:var(--muted);font-weight:400;font-size:13px}.ok{color:var(--ok)}a{color:#0969da}
ul.rw{list-style:none;padding:0}ul.rw li{margin:8px 0}del,ins{display:block;text-decoration:none;padding:2px 8px;border-radius:4px}del{background:#ffebe9}ins{background:#dafbe1}.ln{font-size:12px;color:var(--muted)}
footer{padding:24px 32px;color:var(--muted);font-size:13px}
</style>
</head>
<body>
<header><h1>reqlint report</h1><p>ESLint for requirements · ${escapeHtml(ctx.version)} · preset ${escapeHtml(ctx.preset || 'reqlint:recommended')}</p></header>
<main>
<div class="tiles">
<div class="tile ${s.errorCount ? 'e' : 'ok'}"><b>${s.errorCount}</b>errors</div>
<div class="tile ${s.warningCount ? 'w' : 'ok'}"><b>${s.warningCount}</b>warnings</div>
<div class="tile"><b>${s.files}</b>files</div>
<div class="tile"><b>${s.requirements}</b>requirements</div>
<div class="tile"><b>${s.stories}</b>user stories</div>
<div class="tile"><b>${s.criteria}</b>acceptance criteria</div>
</div>
${ok ? '<p class="ok"><b>0 errors, 0 warnings.</b> Every requirement passed all enabled rules.</p>' : `<h2>Findings by rule</h2><table><thead><tr><th>Rule</th><th class="num">Errors</th><th class="num">Warnings</th><th style="width:40%"></th></tr></thead><tbody>${ruleRows}</tbody></table>`}
${files}
</main>
<footer>Generated by reqlint. All checks are deterministic rules run locally; this report was produced without sending any text to a server.</footer>
</body>
</html>
`;
}
