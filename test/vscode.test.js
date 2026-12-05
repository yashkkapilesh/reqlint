import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { recommended } from './helpers.js';

const require = createRequire(import.meta.url);
const { toDiagnosticSpecs, disableComment, diagnosticMessage, fixTitle, ruleActionTitles } = require('../vscode-extension/lib/convert.js');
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

test('diagnostic messages read as a sentence with the fix on its own line', async () => {
  const linter = await recommended();
  const res = linter.lintText('- The page shall be fast.', 'a.md');
  const spec = toDiagnosticSpecs(res.messages).find((s) => s.ruleId === 'REQ004');
  assert.ok(spec);
  assert.match(spec.message, /^"fast" has no measurable bound\.\nFix: Replace "fast": /);
  assert.equal(spec.ruleName, 'unmeasurable-performance');
  assert.equal(diagnosticMessage({ message: 'Done already.' }), 'Done already.');
});

test('quick-fix titles say what changes, in sentence case', () => {
  assert.equal(fixTitle('if possible', ''), 'Remove "if possible"');
  assert.equal(fixTitle('should', 'shall'), 'Replace "should" with "shall"');
  const long = fixTitle('The system shall lock the account if the user enters a wrong password 5 times.', 'If the user enters a wrong password 5 times, then the system shall lock the account.');
  assert.match(long, /^Rewrite as "If the user enters a wrong password 5 times, then the…"$/);
  assert.ok(long.length <= 72);
  assert.deepEqual(ruleActionTitles('REQ008', 'escape-clause'), {
    disable: 'Disable REQ008 (escape-clause) for this line',
    docs: 'Show documentation for REQ008 (escape-clause)',
  });
});

test('extension ships a 128x128 PNG icon in the family style', () => {
  assert.equal(pkg.icon, 'icon.png');
  const png = readFileSync(new URL('../vscode-extension/icon.png', import.meta.url));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), 128);
  assert.equal(png.readUInt32BE(20), 128);
  assert.ok(pkg.contributes.commands.every((c) => c.category === 'reqlint' && !c.title.startsWith('reqlint')));
});
