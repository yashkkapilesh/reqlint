import { enhanceHtml } from './presentation.js';
// Self-contained HTML report with a strict Content-Security-Policy (no scripts).
// Layout: a highlighter-yellow band with the finding and key figures, the documents
// drawn as an editor minimap next to the most common rules, then findings per file
// grouped by what kind of problem they are.

import { basename } from 'node:path';
import { DOCS_BASE } from '../engine.js';
import { countLabel, summarize } from '../summary.js';
import { suggestRewrite } from '../suggest.js';
import { COLORS, MONO, SANS, fontFaces, headline, humanRule, minimapRows, minimapSvg, plural, statList } from './design.js';
import { displayPath, escapeHtml } from './util.js';

/** What each rule category means for the reader, in the order findings are shown. */
export const CATEGORY_TITLES = {
  verifiability: 'Cannot be tested as written',
  ambiguity: 'Open to interpretation',
  singularity: 'Several requirements in one',
  completeness: 'Something is missing',
  clarity: 'Hard to read',
  stories: 'User story shape',
  structure: 'Structure and EARS form',
  traceability: 'Broken IDs and references',
  other: 'Other rules',
  fatal: 'Could not be read',
};

const MAP_PITCH = 7;
const MAP_WIDTH = 200;
const MAP_MAX_ROWS = 90;
const MAP_MAX_FILES = 12;
const RANKED = 8;

/**
 * Source line with the flagged span wrapped in <mark>, shortened around the span when long.
 * @param {string} line
 * @param {import('../engine.js').LintMessage} m
 */
export function excerpt(line, m) {
  if (!line || !line.trim()) return '';
  let start = Math.max(0, m.column - 1);
  let end = m.endLine === m.line ? Math.max(start, m.endColumn - 1) : line.length;
  if (start >= line.length) start = end = line.length;
  const indent = line.length - line.trimStart().length;
  let from = Math.min(indent, start);
  let to = line.length;
  const pre = start - from > 70;
  if (pre) from = start - 60;
  if (to - end > 90 && to - from > 160) to = Math.max(end + 80, from + 160);
  const before = line.slice(from, start);
  const hit = line.slice(start, end);
  const after = line.slice(end, to);
  const cls = m.severity === 2 ? 'e' : 'w';
  return `${pre ? '…' : ''}${escapeHtml(before)}${hit ? `<mark class="${cls}">${escapeHtml(hit)}</mark>` : ''}${escapeHtml(after)}${to < line.length ? '…' : ''}`;
}

/**
 * Title markup that keeps file names (which contain hyphens) from breaking at a hyphen.
 * @param {string} title
 */
export function titleHtml(title) {
  return escapeHtml(title).replace(/(\S*[-_.]\S*)/g, '<span class="nb">$1</span>');
}

/** @param {1 | 2} sev */
const sevTag = (sev) => `<span class="sev ${sev === 2 ? 'e' : 'w'}">${sev === 2 ? 'Error' : 'Warning'}</span>`;

/** @param {string | null} ruleId */
const docsLink = (ruleId) => `${DOCS_BASE}${escapeHtml(String(ruleId))}.md`;

/** @type {import('./index.js').Formatter} */
function raw_html(results, ctx) {
  const s = summarize(results);
  const h = headline(s, results);
  /** @type {Map<string, string>} */
  const category = new Map((ctx.rules || []).map((r) => [r.meta.id, r.meta.category]));
  const top = s.byRule[0];
  const files = results.map((r, i) => ({ r, i, path: displayPath(ctx.cwd, r.filePath), lines: ctx.sources.get(r.filePath) || [] }));

  // --- Band -------------------------------------------------------------------
  const lede = h.clean
    ? `Every requirement in ${s.files === 1 ? escapeHtml(basename(results[0].filePath)) : plural(s.files, 'file')} passed every enabled rule. Nothing to fix before the sprint.`
    : `The most common problem is ${escapeHtml(humanRule(top.ruleName))}, found ${plural(top.count, 'time')}. Errors fail the build by default; warnings fail it with <code>--max-warnings 0</code>.`;
  const figures = [
    ...(h.clean
      ? [[s.files, s.files === 1 ? 'file' : 'files', '']]
      : [
          [s.errorCount, s.errorCount === 1 ? 'error' : 'errors', 'e'],
          [s.warningCount, s.warningCount === 1 ? 'warning' : 'warnings', 'w'],
        ]),
    [s.requirements, s.requirements === 1 ? 'requirement' : 'requirements', ''],
    [s.stories, s.stories === 1 ? 'user story' : 'user stories', ''],
    [s.criteria, s.criteria === 1 ? 'acceptance criterion' : 'acceptance criteria', ''],
  ]
    .map(([n, label, key]) => `<div><dd>${n}</dd><dt>${key ? `<i class="key ${key}"></i>` : ''}${label}</dt></div>`)
    .join('');

  // --- Picture: minimap + ranked rules ------------------------------------------
  const shown = files.slice(0, MAP_MAX_FILES);
  const maps = shown
    .map(({ r, i, path, lines }) => {
      const rows = minimapRows(lines, r.messages, MAP_MAX_ROWS);
      const height = rows.length * MAP_PITCH;
      const body = minimapSvg(rows, {
        x: 0,
        y: 0,
        width: MAP_WIDTH,
        pitch: MAP_PITCH,
        bar: 3.5,
        gutter: 6,
        link: (row) => `#f${i}-${row.target}`,
        title: (row) => `Line ${row.target}: ${[row.errors ? plural(row.errors, 'error') : '', row.warnings ? plural(row.warnings, 'warning') : ''].filter(Boolean).join(', ')}`,
      });
      const status = r.messages.length ? countLabel(r.errorCount, r.warningCount) : 'No problems';
      return `<figure class="map">
<figcaption><a class="path" href="#file${i}">${escapeHtml(basename(path))}</a><span>${escapeHtml(status)}</span></figcaption>
<svg viewBox="0 0 ${MAP_WIDTH} ${height}" width="100%" height="${height}" preserveAspectRatio="none" role="img" aria-label="${escapeHtml(`Minimap of ${path}: ${status}`)}">${body}</svg>
</figure>`;
    })
    .join('\n');
  const moreFiles = files.length > shown.length ? `<p class="small">And ${plural(files.length - shown.length, 'more file')}, listed below.</p>` : '';
  const max = Math.max(1, ...s.byRule.map((r) => r.count));
  const ranked = s.byRule
    .slice(0, RANKED)
    .map(
      (r) => `<li><span class="n">${r.count}</span><span class="rn">${r.ruleId === 'fatal' ? 'unreadable file' : `<a href="${docsLink(r.ruleId)}">${escapeHtml(humanRule(r.ruleName))}</a>`}<span class="bar ${r.errors ? 'e' : 'w'}" style="width:${Math.max(2, Math.round((r.count / max) * 100))}%"></span></span><code>${escapeHtml(r.ruleId)}</code></li>`,
    )
    .join('\n');
  const kinds = Object.entries(CATEGORY_TITLES)
    .filter(([key]) => !['other', 'fatal'].includes(key))
    .map(([, title]) => `<li><span class="n">0</span><span class="rn">${escapeHtml(title)}</span><code></code></li>`)
    .join('\n');
  const picture = h.clean
    ? `<section class="picture" aria-label="Documents">
<div class="maps-wrap"><h2>Every line passed</h2><p class="small legend">Each bar is a line of the document. No line carries a highlighter mark.</p><div class="maps">${maps}</div>${moreFiles}</div>
<div class="ranked"><h2>Findings by kind</h2><ol>${kinds}</ol></div>
</section>`
    : `<section class="picture" aria-label="Where the problems are">
<div class="maps-wrap"><h2>Where the problems are</h2><p class="small legend"><i class="key e"></i>error <i class="key w"></i>warning. Each bar is a line of the document; select a mark to jump to the finding.</p><div class="maps">${maps}</div>${moreFiles}</div>
<div class="ranked"><h2>Most common rules</h2><ol>${ranked}</ol>${s.byRule.length > RANKED ? `<p class="small"><a href="#rules">All ${s.byRule.length} rules that fired</a></p>` : ''}</div>
</section>`;

  // --- Details per file -----------------------------------------------------------
  const clean = files.filter((f) => !f.r.messages.length);
  const details = files
    .filter((f) => f.r.messages.length)
    .map(({ r, i, path, lines }) => {
      /** @type {Map<string, import('../engine.js').LintMessage[]>} */
      const groups = new Map();
      for (const m of r.messages) {
        const key = m.ruleId ? category.get(m.ruleId) || 'other' : 'fatal';
        const list = groups.get(key) || [];
        list.push(m);
        groups.set(key, list);
      }
      const order = Object.keys(CATEGORY_TITLES);
      const rank = (/** @type {string} */ k) => (order.includes(k) ? order.indexOf(k) : order.length);
      const seen = new Set();
      const blocks = [...groups.entries()]
        .sort((a, b) => rank(a[0]) - rank(b[0]))
        .map(([key, list]) => {
          const rows = [...list]
            .sort((a, b) => a.line - b.line || a.column - b.column)
            .map((m) => {
              const id = `f${i}-${m.line}`;
              const anchor = seen.has(id) ? '' : ` id="${id}"`;
              seen.add(id);
              const src = excerpt(lines[m.line - 1] || '', m);
              return `<tr${anchor}><td class="ln">${m.line}:${m.column}</td><td class="finding"><p>${sevTag(m.severity)} ${escapeHtml(m.message)}</p>${src ? `<div class="code"><code>${src}</code></div>` : ''}${m.hint ? `<p class="fix">${escapeHtml(m.hint)}</p>` : ''}</td><td class="rule">${m.ruleId ? `<a href="${docsLink(m.ruleId)}"><code>${escapeHtml(m.ruleId)}</code></a><span>${escapeHtml(String(m.ruleName))}</span>` : 'fatal'}</td></tr>`;
            })
            .join('\n');
          const title = CATEGORY_TITLES[/** @type {keyof typeof CATEGORY_TITLES} */ (key)] || CATEGORY_TITLES.other;
          return `<h3>${escapeHtml(title)} <span>${list.length}</span></h3>
<div class="table"><table><thead><tr><th class="ln">Line</th><th>Finding and fix</th><th class="rule">Rule</th></tr></thead><tbody>
${rows}
</tbody></table></div>`;
        })
        .join('\n');
      const rewrites = suggestRewrite(lines, r.messages)
        .map((rw) => `<li><span class="ln">Line ${rw.line}</span><div class="code"><del>${escapeHtml(rw.before)}</del><ins>${escapeHtml(rw.after)}</ins></div></li>`)
        .join('\n');
      const counts = statList(r.stats);
      return `<section class="file" id="file${i}">
<h2><code>${escapeHtml(path)}</code></h2>
<p class="sub">${escapeHtml(countLabel(r.errorCount, r.warningCount))} in ${escapeHtml(counts)}.</p>
${blocks}
${rewrites ? `<h3>Draft rewrites <span>deterministic, review before applying</span></h3><ul class="rw">${rewrites}</ul>` : ''}
</section>`;
    })
    .join('\n');
  const cleanNote = clean.length
    ? `<section class="file clean-files">${clean
        .map(({ i, path, r }) => `<p id="file${i}"><code>${escapeHtml(path)}</code> has no problems: ${escapeHtml(statList(r.stats))} passed every enabled rule.</p>`)
        .join('\n')}</section>`
    : '';
  const allRules = s.byRule.length
    ? `<section class="file" id="rules"><h2>All rules that fired</h2>
<div class="table"><table class="rules"><thead><tr><th>Rule</th><th>Kind</th><th class="num">Errors</th><th class="num">Warnings</th></tr></thead><tbody>
${s.byRule
  .map((r) => {
    const cat = r.ruleId === 'fatal' ? 'fatal' : category.get(r.ruleId) || 'other';
    return `<tr><td>${r.ruleId === 'fatal' ? 'fatal' : `<a href="${docsLink(r.ruleId)}"><code>${escapeHtml(r.ruleId)}</code></a> ${escapeHtml(r.ruleName)}`}</td><td>${escapeHtml(CATEGORY_TITLES[/** @type {keyof typeof CATEGORY_TITLES} */ (cat)] || cat)}</td><td class="num">${r.errors}</td><td class="num">${r.warnings}</td></tr>`;
  })
  .join('\n')}
</tbody></table></div></section>`
    : '';

  const meta = `<b>reqlint</b> report on ${plural(s.files, 'file')}, preset ${escapeHtml(String(ctx.preset || 'reqlint:recommended').replace(/^reqlint:/, ''))}, version ${escapeHtml(ctx.version)}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>reqlint: ${escapeHtml(h.title)}</title>
<style>
${fontFaces({ mono: true })}
${CSS}
</style>
</head>
<body>
<header class="band${h.clean ? ' clean' : ''}">
<div class="wrap">
<p class="meta">${meta}</p>
<h1>${titleHtml(h.title)}</h1>
<p class="lede">${lede}</p>
<dl class="figures">${figures}</dl>
</div>
</header>
<main class="wrap">
${picture}
${details}
${cleanNote}
${allRules}
</main>
<footer class="wrap">
<p class="lockup"><b>reqlint</b><span>Part of the PM tools family</span><a href="https://github.com/yashkkapilesh/reqlint">github.com/yashkkapilesh/reqlint</a></p>
<p class="small">Generated locally. Every check is a deterministic rule run on this machine; no text was sent anywhere.</p>
</footer>
</body>
</html>
`;
}

const CSS = `
:root{--paper:${COLORS.paper};--ink:${COLORS.ink};--ink2:${COLORS.ink2};--rule:${COLORS.rule};--field:${COLORS.field};--clean:${COLORS.clean};--err:${COLORS.error};--warn:${COLORS.warning};
--mt:${COLORS.text};--mh:${COLORS.heading};--tint-e:#FDE4E5;--tint-w:#FEF0D6;--del:#FDE4E5;--ins:#DDF3E5;--code:#F6F6F6;color-scheme:light}
:root[data-theme="dark"]{--paper:#121212;--ink:#F2F2F2;--ink2:#ABABAB;--rule:#2C2C2C;--mt:#4A4A4A;--mh:#8C8C8C;--tint-e:rgba(229,72,77,.24);--tint-w:rgba(245,165,36,.22);--del:rgba(229,72,77,.2);--ins:rgba(31,157,85,.24);--code:#1C1C1C;color-scheme:dark}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--paper:#121212;--ink:#F2F2F2;--ink2:#ABABAB;--rule:#2C2C2C;--mt:#4A4A4A;--mh:#8C8C8C;--tint-e:rgba(229,72,77,.24);--tint-w:rgba(245,165,36,.22);--del:rgba(229,72,77,.2);--ins:rgba(31,157,85,.24);--code:#1C1C1C;color-scheme:dark}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:400 16px/1.55 ${SANS}}
.figures dd,.ranked .n,.num{font-variant-numeric:tabular-nums}
code,.ln,.path{font-family:${MONO};font-size:13px}
a{color:inherit;text-decoration-thickness:1px;text-underline-offset:3px}
a:hover{text-decoration-thickness:2px}
a:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.wrap{max-width:calc(1120px + 2 * max(5vw,16px));margin:0 auto;padding:0 max(5vw,16px)}
.small{font-size:13px;color:var(--ink2);margin:8px 0 0}
.band{background:var(--field);color:#111;padding:40px 0 40px}
.band.clean{background:var(--clean)}
.band a,.band code{color:#111}
.meta{margin:0 0 24px;font-size:13px}
.meta b{font-weight:700}
h1 .nb{display:inline-block;max-width:100%;overflow-wrap:anywhere}
h1{font-size:clamp(36px,6vw,52px);font-weight:800;line-height:1.05;letter-spacing:-.02em;margin:0;max-width:22ch;overflow-wrap:anywhere}
.lede{margin:16px 0 0;max-width:70ch}
.lede code{font-size:14px;white-space:nowrap}
.figures{display:flex;flex-wrap:wrap;margin:32px 0 0;padding:0}
.figures div{display:flex;flex-direction:column;padding:0 32px 0 0;margin:0 32px 16px 0;border-right:1px solid rgba(17,17,17,.22);min-width:0}
.figures div:last-child{border-right:0;margin-right:0}
.figures dd{margin:0;font-size:48px;font-weight:800;line-height:1;letter-spacing:-.02em}
.figures dt{font-size:13px;margin-top:8px;display:flex;align-items:center;gap:6px}
.key{display:inline-block;width:10px;height:10px;flex:none}
.key.e{background:var(--err)}.key.w{background:var(--warn)}
.legend .key{margin:0 2px 0 0;vertical-align:-1px}
.legend .key.w{margin-left:8px}
h2{font-size:24px;font-weight:700;line-height:1.2;margin:0 0 8px;letter-spacing:-.01em}
h2 code{font-size:inherit;font-weight:600;overflow-wrap:anywhere}
.picture{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,340px);gap:48px;padding:40px 0 48px;border-bottom:1px solid var(--rule)}
.maps-wrap,.ranked{min-width:0}
.maps{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:24px;margin-top:24px;align-items:start}
.map{margin:0;min-width:0;max-width:440px}
.map figcaption{display:flex;flex-direction:column;margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid var(--rule)}
.map figcaption a{font-weight:600;overflow-wrap:anywhere}
.map figcaption span{font-size:13px;color:var(--ink2)}
.map svg{display:block;overflow:visible}
.map .t{fill:var(--mt);pointer-events:none}.map .h{fill:var(--mh);pointer-events:none}
.map .e{fill:var(--err)}.map .w{fill:var(--warn)}
.map a:hover rect,.map a:focus rect{opacity:.7}
.ranked ol{list-style:none;margin:24px 0 0;padding:0}
.ranked li{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:12px;align-items:baseline;padding:10px 0;border-bottom:1px solid var(--rule)}
.ranked li:first-child{border-top:1px solid var(--rule)}
.ranked .n{font-weight:800;font-size:24px;line-height:1}
.ranked .rn{min-width:0}
.ranked .bar{display:block;height:4px;margin-top:8px}
.bar.e{background:var(--err)}.bar.w{background:var(--warn)}
.ranked code{color:var(--ink2)}
.ranked a{text-decoration:none}.ranked a:hover{text-decoration:underline}
.file{padding:48px 0 8px}
.sub{margin:0;color:var(--ink2)}
h3{font-size:16px;font-weight:700;margin:32px 0 8px}
h3 span{font-weight:400;color:var(--ink2);margin-left:6px}
.table{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:16px}
th{font-size:13px;font-weight:600;color:var(--ink2);text-align:left;padding:8px 16px 8px 0;border-bottom:1px solid var(--ink)}
td{padding:14px 16px 14px 0;border-bottom:1px solid var(--rule);vertical-align:top;min-width:0}
th:last-child,td:last-child{padding-right:0}
td.ln{white-space:nowrap;color:var(--ink2);padding-top:17px;width:72px}
.finding{min-width:0}
.finding p{margin:0;max-width:70ch}
.sev{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;margin-right:6px}
.sev:before{content:"";width:10px;height:10px;display:inline-block}
.sev.e:before{background:var(--err)}.sev.w:before{background:var(--warn)}
.code{overflow-x:auto;margin:8px 0 0}
.code code{display:block;white-space:pre-wrap;overflow-wrap:anywhere;background:var(--code);padding:8px 10px;line-height:1.6}
mark{color:inherit;padding:1px 0}
mark.e{background:var(--tint-e);box-shadow:inset 0 -2px var(--err)}
mark.w{background:var(--tint-w);box-shadow:inset 0 -2px var(--warn)}
.fix{color:var(--ink2);margin-top:8px!important}
td.rule{width:220px}
td.rule span{display:block;font-size:13px;color:var(--ink2);overflow-wrap:anywhere}
.num{text-align:right;white-space:nowrap}
table.rules td{padding:10px 16px 10px 0}
.rw{list-style:none;margin:0;padding:0}
.rw li{padding:12px 0;border-bottom:1px solid var(--rule)}
.rw .ln{color:var(--ink2)}
del,ins{display:block;text-decoration:none;font-family:${MONO};font-size:13px;padding:6px 10px;white-space:pre-wrap;overflow-wrap:anywhere}
del{background:var(--del)}ins{background:var(--ins)}
del:before{content:"− "}ins:before{content:"+ "}
.clean-files p{margin:0 0 8px}
footer{margin-top:56px;padding-top:24px;padding-bottom:48px;border-top:1px solid var(--rule)}
.lockup{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0;font-size:13px}
.lockup b{font-weight:700}
@media (max-width:860px){.picture{grid-template-columns:minmax(0,1fr);gap:40px}.figures div{padding-right:20px;margin-right:20px}}
@media (max-width:560px){.band{padding:32px 0}.figures div{padding-right:0;margin-right:28px;border-right:0}.figures dd{font-size:36px}
.maps{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
table,thead,tbody,tr,td{display:block}thead{display:none}tr{border-bottom:1px solid var(--rule);padding:12px 0}td{border:0;padding:0}
td.ln{padding:0 0 4px;width:auto}td.rule{width:auto;margin-top:8px;display:flex;gap:8px;align-items:baseline}td.rule span{display:inline}
table.rules tr{display:grid;grid-template-columns:1fr auto auto;gap:4px 16px}table.rules td:nth-child(2){grid-column:1/-1;order:5;font-size:13px;color:var(--ink2)}table.rules td{padding:0}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
`;

export function html(...args) { return enhanceHtml(raw_html(...args)); }
