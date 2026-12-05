import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { recommended } from './helpers.js';

const require = createRequire(import.meta.url);
const { toDiagnosticSpecs, disableComment } = require('../vscode-extension/lib/convert.js');
const pkg = require('../vscode-extension/package.json');

test('extension manifest contributes commands and settings', () => {
  assert.equal(pkg.main, './extension.js');
  assert.ok(pkg.contributes.commands.some((c) => c.command === 'reqlint.lintActiveFile'));
  assert.ok(pkg.contributes.configuration.properties['reqlint.run']);
  assert.ok(!pkg.dependencies, 'extension must have zero runtime dependencies');
});

test('lint messages convert to 0-based diagnostics with quick-fix data', async () => {
  const linter = await recommended();
  const res = linter.lintText('- The system shall encrypt backups if possible.', 'a.md');
  const specs = toDiagnosticSpecs(res.messages);
  const esc = specs.find((s) => s.ruleId === 'REQ008');
  assert.ok(esc);
  assert.equal(esc.range.startLine, 0);
  assert.equal(esc.range.startChar, 35);
  assert.equal(esc.fix.text, '');
  assert.match(esc.docsUrl, /REQ008\.md$/);
});

test('disable comments match the file type', () => {
  assert.equal(disableComment('a.md', 'REQ001', '  '), '  <!-- reqlint-disable-next-line REQ001 -->\n');
  assert.equal(disableComment('a.feature', 'REQ025', ''), '# reqlint-disable-next-line REQ025\n');
  assert.equal(disableComment('a.csv', 'REQ001', ''), null);
});
