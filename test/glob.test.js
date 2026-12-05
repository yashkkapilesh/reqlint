import { test } from 'node:test';
import assert from 'node:assert/strict';
import { globToRegExp, expandPatterns } from '../src/glob.js';
import { fileURLToPath } from 'node:url';

test('globToRegExp supports **, *, ? and braces', () => {
  assert.ok(globToRegExp('docs/**/*.md').test('docs/a/b/c.md'));
  assert.ok(globToRegExp('docs/**/*.md').test('docs/c.md'));
  assert.ok(!globToRegExp('docs/*.md').test('docs/a/c.md'));
  assert.ok(globToRegExp('specs/*.{md,feature}').test('specs/x.feature'));
  assert.ok(globToRegExp('a?.txt').test('ab.txt'));
});

test('expandPatterns walks directories and globs, skipping unsupported files', () => {
  const cwd = fileURLToPath(new URL('..', import.meta.url));
  const exts = ['.md', '.csv', '.feature', '.txt'];
  const { files } = expandPatterns(['examples'], { cwd, extensions: exts });
  assert.ok(files.some((f) => f.endsWith('examples/jira-export.csv')));
  assert.ok(!files.some((f) => f.endsWith('.js')));
  const g = expandPatterns(['examples/*.feature'], { cwd, extensions: exts });
  assert.equal(g.files.length, 1);
  const none = expandPatterns(['nope/**/*.md'], { cwd, extensions: exts });
  assert.deepEqual(none.unmatched, ['nope/**/*.md']);
});
