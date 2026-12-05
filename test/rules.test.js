import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { recommended, ids } from './helpers.js';

const linter = await recommended();

test('registry has 25 built-in rules with unique ids and names', () => {
  assert.equal(linter.registry.rules.length, 25);
  const idsSet = new Set(linter.registry.rules.map((r) => r.meta.id));
  const names = new Set(linter.registry.rules.map((r) => r.meta.name));
  assert.equal(idsSet.size, 25);
  assert.equal(names.size, 25);
  for (let i = 1; i <= 25; i++) assert.ok(idsSet.has(`REQ${String(i).padStart(3, '0')}`));
});

test('every rule has a docs page', () => {
  for (const r of linter.registry.rules) {
    assert.ok(existsSync(new URL(`../docs/rules/${r.meta.id}.md`, import.meta.url)), `${r.meta.id} docs page missing`);
  }
});

for (const rule of linter.registry.rules) {
  test(`${rule.meta.id} ${rule.meta.name}: bad examples are flagged, good examples pass`, () => {
    for (const bad of rule.meta.docs.bad) {
      const hits = linter.lintText(bad, 'example.md').messages.filter((m) => m.ruleId === rule.meta.id);
      assert.ok(hits.length > 0, `expected ${rule.meta.id} on: ${bad}`);
      for (const h of hits) assert.ok(h.line >= 1 && h.column >= 1);
    }
    for (const good of rule.meta.docs.good) {
      const hits = linter.lintText(good, 'example.md').messages.filter((m) => m.ruleId === rule.meta.id);
      assert.deepEqual(hits.map((h) => h.message), [], `unexpected ${rule.meta.id} on: ${good}`);
    }
  });
}

test('linting is deterministic', () => {
  const text = '- The system shall be fast, robust and user-friendly if possible, etc.';
  const a = JSON.stringify(linter.lintText(text, 'x.md'));
  const b = JSON.stringify(linter.lintText(text, 'x.md'));
  assert.equal(a, b);
});

test('columns point at the offending word', () => {
  const res = linter.lintText('- The portal shall be robust.\n', 'x.md');
  const m = res.messages.find((x) => x.ruleId === 'REQ001');
  assert.ok(m);
  assert.equal(m.line, 1);
  assert.equal(m.column, 23);
  assert.equal(m.endColumn, 29);
});

test('unmeasurable-performance is skipped when a number is present', async () => {
  assert.ok(!(await ids('- The page shall load fast, within 2 seconds.')).includes('REQ004'));
  assert.ok((await ids('- The page shall load fast.')).includes('REQ004'));
});

test('passive-no-actor proposes an active rewrite', () => {
  const res = linter.lintText('- Events shall be logged to the audit store.', 'x.md');
  const m = res.messages.find((x) => x.ruleId === 'REQ005');
  assert.ok(m);
  assert.match(String(m.hint), /The system shall log events to the audit store\./);
});

test('ears-conformance reorders a trailing trigger deterministically', () => {
  const res = linter.lintText('- The app shall sync drafts when the device reconnects.', 'x.md');
  const m = res.messages.find((x) => x.ruleId === 'REQ021');
  assert.ok(m && m.fix);
  assert.equal(m.fix.text, 'When the device reconnects, the app shall sync drafts.');
});

test('ears-conformance accepts the five EARS patterns', async () => {
  const doc = [
    '- The app shall store drafts locally.',
    '- When the user taps Send, the app shall send the message.',
    '- While the device is offline, the app shall queue messages.',
    '- If the upload fails, then the app shall retry once after 30 seconds.',
    '- Where dark mode is enabled, the app shall use the dark palette.',
  ].join('\n');
  assert.ok(!(await ids(doc)).includes('REQ021'));
});

test('escape-clause and open-ended-list offer deletion fixes', () => {
  const res = linter.lintText('- The system shall encrypt backups if possible.\n- The export shall support CSV, PDF, etc.', 'x.md');
  const esc = res.messages.find((x) => x.ruleId === 'REQ008');
  const etc = res.messages.find((x) => x.ruleId === 'REQ015');
  assert.equal(esc?.fix?.text, '');
  assert.equal(etc?.fix?.text, '');
});

test('duplicate-id and dangling-reference work across files', async () => {
  const results = linter.lintSources([
    { path: 'a.md', text: '- REQ-001: The system shall export invoices.\n' },
    { path: 'b.md', text: '- REQ-001: The system shall email invoices.\n- REQ-002: The system shall archive the export from REQ-001 and REQ-077.\n' },
  ]);
  const b = results[1].messages.map((m) => `${m.ruleId}:${m.line}`);
  assert.ok(b.includes('REQ023:1'));
  const dangling = results[1].messages.filter((m) => m.ruleId === 'REQ024');
  assert.equal(dangling.length, 1);
  assert.match(dangling[0].message, /REQ-077/);
  assert.equal(results[0].messages.filter((m) => m.ruleId === 'REQ023').length, 0);
});

test('story rules: missing AC, format, size', async () => {
  const story = '## Stories\n\nAs a user I want to search and filter and sort products.\n';
  const r = await ids(story);
  assert.ok(r.includes('REQ018'));
  assert.ok(r.includes('REQ019'));
  assert.ok(r.includes('REQ020'));
});
