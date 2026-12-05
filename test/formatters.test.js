import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getFormatter } from '../src/formatters/index.js';
import { badgeData, staticBadgeUrl } from '../src/formatters/badge.js';
import { fitText, minimapRows, textWidth, truncate } from '../src/formatters/design.js';
import { excerpt } from '../src/formatters/html.js';
import { wrapText } from '../src/formatters/stylish.js';
import { recommended } from './helpers.js';

const linter = await recommended();
const evil = '- REQ-1: The <script>alert(1)</script> page shall be fast & "nice".\n';
const results = [linter.lintText(evil, '/repo/docs/a.md')];
const ctx = { cwd: '/repo', version: '0.1.0', rules: linter.registry.rules, sources: new Map([['/repo/docs/a.md', evil.split('\n')]]) };

test('json output is ESLint-compatible', () => {
  const data = JSON.parse(getFormatter('json')(results, ctx));
  assert.equal(data[0].filePath, 'docs/a.md');
  assert.ok(data[0].messages.length > 0);
  assert.equal(typeof data[0].errorCount, 'number');
  assert.match(data[0].messages[0].docsUrl, /docs\/rules\/REQ\d{3}\.md$/);
});

test('sarif output is valid 2.1.0 with rules and relative URIs', () => {
  const log = JSON.parse(getFormatter('sarif')(results, ctx));
  assert.equal(log.version, '2.1.0');
  const run = log.runs[0];
  assert.equal(run.tool.driver.name, 'reqlint');
  assert.equal(run.tool.driver.rules.length, 25);
  const r = run.results[0];
  assert.equal(r.locations[0].physicalLocation.artifactLocation.uri, 'docs/a.md');
  assert.ok(['error', 'warning'].includes(r.level));
  assert.equal(typeof r.ruleIndex, 'number');
});

test('github annotations escape properties and data', () => {
  const out = getFormatter('github')(results, ctx);
  assert.match(out, /^::(error|warning) file=docs\/a\.md,line=1,col=\d+/m);
  assert.match(out, /::notice title=reqlint::/);
  const fake = [{ ...results[0], messages: [{ ...results[0].messages[0], message: 'a%b\nc' }] }];
  assert.match(getFormatter('github')(fake, ctx), /a%25b%0Ac/);
});

test('html report escapes user text and sets a strict CSP', () => {
  const html = getFormatter('html')(results, ctx);
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.match(html, /Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:"/);
  assert.ok(!/<script/i.test(html));
  assert.ok(!/(src|href)="(https?:)?\/\/(?!github\.com\/yashkkapilesh)/.test(html), 'no remote resources');
});

test('html report leads with the finding, figures, minimap and grouped findings', () => {
  const out = getFormatter('html')(results, { ...ctx, preset: 'reqlint:recommended' });
  assert.match(out, /<h1>\d+ problems? in <span class="nb">a\.md<\/span><\/h1>/);
  assert.match(out, /<dl class="figures">/);
  assert.match(out, /<figure class="map">[\s\S]*<svg viewBox/);
  assert.match(out, /<h3>(Open to interpretation|Hard to read|Cannot be tested as written) <span>\d+<\/span><\/h3>/);
  assert.match(out, /<mark class="[ew]">[^<]+<\/mark>/);
  assert.match(out, /<a href="#f0-1"><title>Line 1: /);
  assert.match(out, /Part of the PM tools family/);
  assert.match(out, /@font-face\{font-family:"Schibsted Grotesk";src:url\(data:font\/woff2;base64,/);
});

test('html report has a calm clean state', () => {
  const ok = [linter.lintText('- REQ-1: The API shall respond within 2 seconds.', '/repo/ok.md')];
  const out = getFormatter('html')(ok, { ...ctx, sources: new Map([['/repo/ok.md', ['- REQ-1: The API shall respond within 2 seconds.']]]) });
  assert.match(out, /<header class="band clean">/);
  assert.match(out, /<h1>0 errors, 0 warnings<\/h1>/);
  assert.match(out, /Every line passed/);
});

test('excerpt marks the flagged span and escapes it', () => {
  const m = { line: 1, column: 5, endLine: 1, endColumn: 8, severity: 2 };
  assert.equal(excerpt('The <b> is fast', /** @type {any} */ (m)), 'The <mark class="e">&lt;b&gt;</mark> is fast');
  const long = `${'x '.repeat(100)}fast${' y'.repeat(100)}`;
  const cut = excerpt(long, /** @type {any} */ ({ line: 1, column: 201, endLine: 1, endColumn: 205, severity: 1 }));
  assert.match(cut, /^…/);
  assert.match(cut, /…$/);
  assert.match(cut, /<mark class="w">fast<\/mark>/);
});

test('svg card is 1200x630, full-bleed, self-contained and escaped', () => {
  const svg = getFormatter('svg')(results, ctx);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="1200" height="630" viewBox="0 0 1200 630"/);
  assert.match(svg, /<rect width="1200" height="630" fill="#FFE45C"\/>/);
  assert.ok(!/href=|@import/.test(svg));
  assert.ok(!/url\((?!data:font\/woff2;base64,)/.test(svg), 'only embedded fonts');
  assert.ok(!svg.includes('<script'));
  assert.match(svg, /Part of the PM tools family/);
});

test('svg card escapes and truncates hostile file names', () => {
  const path = '/repo/<img onerror=x> a really very extremely long requirements file name.md';
  const r = [linter.lintText(evil, path)];
  const svg = getFormatter('svg')(r, { ...ctx, sources: new Map([[path, evil.split('\n')]]) });
  assert.ok(!svg.includes('<img'));
  assert.match(svg, /&lt;img onerror=x&gt;/);
  assert.match(svg, /…/);
});

test('svg clean card uses the green field', () => {
  const ok = [linter.lintText('- REQ-1: The API shall respond within 2 seconds.', '/repo/ok.md')];
  const svg = getFormatter('svg')(ok, { ...ctx, sources: new Map() });
  assert.match(svg, /fill="#1F9D55"/);
  assert.match(svg, />0 errors,<\/text>/);
  assert.match(svg, />0 warnings<\/text>/);
});

test('text fitting wraps, balances, shrinks and truncates', () => {
  assert.ok(Math.abs(textWidth('reqlint', 100, 700) - textWidth('reqlint', 100, 800)) < 40);
  const one = fitText('short', { maxWidth: 500, size: 52 });
  assert.deepEqual(one, { lines: ['short'], size: 52 });
  const two = fitText('problems in 3 of 4 files', { maxWidth: 420, size: 52, weight: 800 });
  assert.equal(two.lines.length, 2);
  assert.ok(two.lines.every((l) => textWidth(l, two.size, 800) <= 420));
  const long = fitText('word '.repeat(80), { maxWidth: 300, size: 40, minSize: 30, maxLines: 2 });
  assert.equal(long.size, 30);
  assert.equal(long.lines.length, 2);
  assert.match(long.lines[1], /…$/);
  assert.ok(textWidth(long.lines[1], 30) <= 300);
  assert.equal(truncate('abc', 1000, 16), 'abc');
  assert.match(truncate('a'.repeat(200), 100, 16), /…$/);
});

test('minimap rows mark flagged spans and bucket long documents', () => {
  const lines = ['# Title', '', '- The page shall be fast.'];
  const msgs = [{ line: 3, column: 21, endLine: 3, endColumn: 25, severity: 2 }];
  const rows = minimapRows(lines, /** @type {any} */ (msgs));
  assert.equal(rows.length, 3);
  assert.equal(rows[0].heading, true);
  assert.equal(rows[2].severity, 2);
  assert.deepEqual(rows[2].marks, [{ start: 20, end: 24, severity: 2 }]);
  const big = minimapRows(Array.from({ length: 1000 }, () => 'text'), /** @type {any} */ ([{ line: 999, column: 1, endLine: 999, endColumn: 3, severity: 1 }]), 100);
  assert.equal(big.length, 100);
  assert.equal(big[99].severity, 1);
  assert.equal(big[99].target, 999);
});

test('markdown report escapes pipes and HTML, no emoji', () => {
  const md = getFormatter('md')(results, ctx);
  assert.match(md, /^## reqlint: \d+ problems? in a\.md/);
  assert.ok(!md.includes('<script>'));
  assert.ok(!/[\u{1F300}-\u{1FAFF}\u2705\u274C\u26A0]/u.test(md));
  assert.match(md, /Part of the PM tools family|part of the PM tools family/);
});

test('badge colours and shields endpoint schema', () => {
  assert.deepEqual(badgeData([linter.lintText('- REQ-1: The API shall respond within 2 seconds.', 'a.md')]), {
    schemaVersion: 1,
    label: 'reqlint',
    message: '0 errors, 0 warnings',
    color: '1F9D55',
    labelColor: '111111',
  });
  assert.equal(badgeData(results).color, 'F5A524');
  assert.equal(badgeData([linter.lintText('- The page shall be fast.', 'a.md')]).color, 'E5484D');
  assert.equal(
    staticBadgeUrl({ label: 'reqlint', message: '0 errors, 0 warnings', color: '1F9D55', labelColor: '111111' }),
    'https://img.shields.io/badge/reqlint-0%20errors%2C%200%20warnings-1F9D55?labelColor=111111',
  );
});

test('stylish output summarises problems', () => {
  const out = getFormatter('stylish')(results, { ...ctx, color: false, fixSuggestions: true });
  assert.match(out, /docs\/a\.md/);
  assert.match(out, /✖ \d+ problems? \(\d+ errors?, \d+ warnings?\)/);
  assert.match(out, /hint/);
  assert.match(out, /Most common/);
  assert.ok(!out.includes('\u001b['), 'no colour codes when colour is off');
});

test('stylish output fits 80 columns and aligns columns across files', () => {
  const two = [linter.lintText(evil, '/repo/docs/a.md'), linter.lintText('- The system shall be fast and user-friendly and robust, ideally, as appropriate.\n', '/repo/b.md')];
  const out = getFormatter('stylish')(two, { ...ctx, color: false, fixSuggestions: true });
  for (const line of out.split('\n')) assert.ok([...line].length <= 80, `too wide: ${line}`);
  const rows = out.split('\n').filter((l) => /^ {2}\d+:\d+ /.test(l));
  const sevCol = new Set(rows.map((l) => l.search(/error|warning/)));
  assert.equal(sevCol.size, 1, 'severity column aligned');
});

test('stylish colours only severities when colour is on', () => {
  const out = getFormatter('stylish')(results, { ...ctx, color: true });
  assert.match(out, /\u001b\[33mwarning\u001b\[39m|\u001b\[31merror {2}\u001b\[39m/);
});

test('wrapText wraps words and splits long tokens', () => {
  assert.deepEqual(wrapText('aa bb cc', 5), ['aa bb', 'cc']);
  assert.deepEqual(wrapText('abcdefghij', 4), ['abcd', 'efgh', 'ij']);
});

test('unknown format throws', () => {
  assert.throws(() => getFormatter('xml'), /Unknown format/);
});
