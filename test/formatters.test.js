import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getFormatter } from '../src/formatters/index.js';
import { badgeData, staticBadgeUrl } from '../src/formatters/badge.js';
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
  assert.match(html, /Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"/);
  assert.ok(!/<script/i.test(html));
});

test('svg card is self-contained and escaped', () => {
  const svg = getFormatter('svg')(results, ctx);
  assert.match(svg, /^<svg xmlns/);
  assert.ok(!/href=|@import|url\(/.test(svg));
});

test('markdown report escapes pipes and HTML', () => {
  const md = getFormatter('md')(results, ctx);
  assert.match(md, /## reqlint report/);
  assert.ok(!md.includes('<script>'));
});

test('badge colours and shields endpoint schema', () => {
  assert.deepEqual(badgeData([linter.lintText('- REQ-1: The API shall respond within 2 seconds.', 'a.md')]), {
    schemaVersion: 1,
    label: 'reqlint',
    message: '0 errors, 0 warnings',
    color: 'brightgreen',
  });
  assert.equal(badgeData(results).color, 'yellow');
  assert.equal(badgeData([linter.lintText('- The page shall be fast.', 'a.md')]).color, 'red');
  assert.equal(staticBadgeUrl({ label: 'reqlint', message: '0 errors, 0 warnings', color: 'brightgreen' }), 'https://img.shields.io/badge/reqlint-0%20errors%2C%200%20warnings-brightgreen');
});

test('stylish output summarises problems', () => {
  const out = getFormatter('stylish')(results, { ...ctx, color: false, fixSuggestions: true });
  assert.match(out, /docs\/a\.md/);
  assert.match(out, /✖ \d+ problems? \(\d+ errors?, \d+ warnings?\)/);
  assert.match(out, /hint/);
});

test('unknown format throws', () => {
  assert.throws(() => getFormatter('xml'), /Unknown format/);
});
