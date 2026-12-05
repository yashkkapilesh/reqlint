import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLinter, ConfigError } from '../src/index.js';
import { collectDirectives } from '../src/directives.js';

const tmp = () => mkdtempSync(join(tmpdir(), 'reqlint-'));

test('strict preset escalates severities and tightens options', async () => {
  const strict = await createLinter({ useConfigFile: false, preset: 'strict' });
  assert.equal(strict.config.rules.get('REQ001')?.severity, 2);
  assert.equal(strict.config.rules.get('REQ017')?.options.maxWords, 25);
  const rec = await createLinter({ useConfigFile: false });
  assert.equal(rec.config.rules.get('REQ001')?.severity, 1);
  assert.equal(rec.config.rules.get('REQ017')?.options.maxWords, 35);
});

test('.reqlintrc.json is discovered upward and applied (by id or name, with options)', async () => {
  const dir = tmp();
  writeFileSync(
    join(dir, '.reqlintrc.json'),
    JSON.stringify({ extends: 'reqlint:strict', rules: { REQ001: 'off', 'long-sentence': ['warn', { maxWords: 10 }] } }),
  );
  mkdirSync(join(dir, 'docs'));
  const linter = await createLinter({ cwd: join(dir, 'docs') });
  assert.equal(linter.config.preset, 'reqlint:strict');
  assert.equal(linter.config.rules.get('REQ001')?.severity, 0);
  assert.deepEqual(linter.config.rules.get('REQ017'), { severity: 1, options: { maxWords: 10 } });
});

test('extends can chain a relative JSON file', async () => {
  const dir = tmp();
  writeFileSync(join(dir, 'base.json'), JSON.stringify({ rules: { REQ003: 'error' } }));
  writeFileSync(join(dir, '.reqlintrc.json'), JSON.stringify({ extends: ['reqlint:recommended', './base.json'] }));
  const linter = await createLinter({ cwd: dir });
  assert.equal(linter.config.rules.get('REQ003')?.severity, 2);
});

test('unknown rules, bad severities and bad JSON are config errors', async () => {
  const dir = tmp();
  writeFileSync(join(dir, '.reqlintrc.json'), JSON.stringify({ rules: { 'no-such-rule': 'warn' } }));
  await assert.rejects(createLinter({ cwd: dir }), ConfigError);
  writeFileSync(join(dir, '.reqlintrc.json'), JSON.stringify({ rules: { REQ001: 'loud' } }));
  await assert.rejects(createLinter({ cwd: dir }), /invalid severity/);
  writeFileSync(join(dir, '.reqlintrc.json'), '{ nope');
  await assert.rejects(createLinter({ cwd: dir }), /invalid JSON/);
  writeFileSync(join(dir, '.reqlintrc.json'), JSON.stringify({ plugins: ['x'] }));
  await assert.rejects(createLinter({ cwd: dir }), /unknown config key/);
});

test('custom word lists and allowWords', async () => {
  const linter = await createLinter({ useConfigFile: false, inline: { words: { vague: ['snappy'] }, allowWords: ['robust'] } });
  const res = linter.lintText('- The UI shall be snappy and robust.', 'a.md');
  const vague = res.messages.filter((m) => m.ruleId === 'REQ001').map((m) => m.message);
  assert.equal(vague.length, 1);
  assert.match(vague[0], /snappy/);
});

test('--rule overrides win over config', async () => {
  const linter = await createLinter({ useConfigFile: false, ruleOverrides: ['REQ021:off', 'weasel-words=error'] });
  assert.equal(linter.config.rules.get('REQ021')?.severity, 0);
  assert.equal(linter.config.rules.get('REQ002')?.severity, 2);
  await assert.rejects(createLinter({ useConfigFile: false, ruleOverrides: ['REQ021'] }), /expected RULE/);
});

test('inline directives: disable-next-line, disable-line, block disable/enable', async () => {
  const linter = await createLinter({ useConfigFile: false });
  const text = [
    '<!-- reqlint-disable-next-line REQ001 -->',
    '- The portal shall be robust.',
    '- The portal shall be robust. <!-- reqlint-disable-line vague-adjective -->',
    '<!-- reqlint-disable -->',
    '- The portal shall be robust and fast.',
    '<!-- reqlint-enable -->',
    '- The portal shall be robust.',
  ].join('\n');
  const lines = linter.lintText(text, 'a.md').messages.filter((m) => m.ruleId === 'REQ001').map((m) => m.line);
  assert.deepEqual(lines, [7]);
  const noInline = await createLinter({ useConfigFile: false, inlineConfig: false });
  assert.equal(noInline.lintText(text, 'a.md').messages.filter((m) => m.ruleId === 'REQ001').length, 4);
});

test('directives parser handles rule lists with reasons', () => {
  const d = collectDirectives(['# reqlint-disable-next-line REQ014, REQ001 -- tracked in JIRA-1', 'x']);
  assert.equal(d.isDisabled('REQ014', 'tbd-placeholder', 2), true);
  assert.equal(d.isDisabled('REQ002', 'weasel-words', 2), false);
});

test('rulesDirs loads custom rules (opt-in)', async () => {
  const linter = await createLinter({ useConfigFile: false, rulesDirs: [new URL('../examples/custom-rules', import.meta.url).pathname] });
  assert.ok(linter.registry.get('ACME001'));
  const res = linter.lintText('- The system shall sync orders to the Hub.', 'a.md');
  assert.ok(res.messages.some((m) => m.ruleId === 'ACME001'));
});

test('ignorePatterns exclude files when expanding globs', async () => {
  const dir = tmp();
  mkdirSync(join(dir, 'docs', 'archive'), { recursive: true });
  writeFileSync(join(dir, 'docs', 'a.md'), '- The system shall be fast.\n');
  writeFileSync(join(dir, 'docs', 'archive', 'old.md'), '- The system shall be fast.\n');
  writeFileSync(join(dir, '.reqlintrc.json'), JSON.stringify({ ignorePatterns: ['docs/archive/**'] }));
  const linter = await createLinter({ cwd: dir });
  const { results } = linter.lintFiles(['docs/**/*.md']);
  assert.deepEqual(results.map((r) => r.filePath.slice(dir.length)), ['/docs/a.md']);
});
