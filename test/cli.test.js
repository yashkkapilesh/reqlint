import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, parseArgs } from '../src/cli.js';

const root = fileURLToPath(new URL('..', import.meta.url));

/** @param {string[]} args @param {object} [io] */
async function cli(args, io = {}) {
  let out = '';
  let err = '';
  const code = await run(args, { stdout: (s) => (out += s), stderr: (s) => (err += s), cwd: root, isTTY: false, env: {}, ...io });
  return { code, out, err };
}

test('exit 0 on a clean spec, 1 on errors', async () => {
  assert.equal((await cli(['--no-config', 'examples/clean-ears-spec.md'])).code, 0);
  const messy = await cli(['--no-config', 'examples/messy-brd.md']);
  assert.equal(messy.code, 1);
  assert.match(messy.out, /12:32 +error +"fast" has no measurable bound +REQ004\n/);
  assert.match(messy.out, /Most common\n {4}4 {2}REQ009 {2}universal-quantifier/);
});

test('--max-warnings gates on warnings only', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'reqlint-'));
  writeFileSync(join(dir, 'w.md'), '- REQ-1: The portal shall be robust within 2 seconds.\n');
  assert.equal((await cli(['--no-config', 'w.md'], { cwd: dir })).code, 0);
  const r = await cli(['--no-config', 'w.md', '--max-warnings', '0'], { cwd: dir });
  assert.equal(r.code, 1);
  assert.match(r.err, /too many warnings/);
});

test('usage and config errors exit 2', async () => {
  assert.equal((await cli([])).code, 2);
  assert.equal((await cli(['--bogus'])).code, 2);
  assert.equal((await cli(['--no-config', 'does/not/exist.md'])).code, 2);
  assert.equal((await cli(['--no-config', '--format', 'xml', 'examples/clean-ears-spec.md'])).code, 2);
  assert.equal((await cli(['--no-config', '--rule', 'NOPE:off', 'examples/clean-ears-spec.md'])).code, 2);
});

test('--demo runs keyless on bundled examples and exits 0', async () => {
  const r = await cli(['--demo']);
  assert.equal(r.code, 0);
  assert.match(r.out, /examples\/messy-brd\.md/);
  assert.match(r.err, /keyless/);
});

test('side outputs: --html --svg --sarif --badge', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'reqlint-'));
  const r = await cli(
    ['--no-config', join(root, 'examples/messy-brd.md'), '-f', 'json', '-o', 'out.json', '--html', '--svg', 'card.svg', '--sarif', '--badge', 'b.json'],
    { cwd: dir },
  );
  assert.equal(r.code, 1);
  for (const f of ['out.json', 'reqlint-report.html', 'card.svg', 'reqlint.sarif', 'b.json']) assert.ok(existsSync(join(dir, f)), f);
  const badge = JSON.parse(readFileSync(join(dir, 'b.json'), 'utf8'));
  assert.equal(badge.schemaVersion, 1);
  assert.equal(badge.color, 'E5484D');
  assert.equal(badge.labelColor, '111111');
  assert.match(r.err, /img\.shields\.io\/badge\/reqlint-/);
});

test('--init writes a starter config once', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'reqlint-'));
  assert.equal((await cli(['--init'], { cwd: dir })).code, 0);
  const cfg = JSON.parse(readFileSync(join(dir, '.reqlintrc.json'), 'utf8'));
  assert.equal(cfg.extends, 'reqlint:recommended');
  assert.equal((await cli(['--init'], { cwd: dir })).code, 2);
});

test('--list-rules and --print-config', async () => {
  const list = await cli(['--list-rules', '--no-config']);
  assert.equal(list.out.trim().split('\n').length, 25);
  const cfg = JSON.parse((await cli(['--print-config', '--no-config', '--preset', 'strict'])).out);
  assert.equal(cfg.preset, 'reqlint:strict');
});

test('--fix-suggestions prints draft rewrites', async () => {
  const r = await cli(['--no-config', 'examples/messy-brd.md', '--fix-suggestions']);
  assert.match(r.out, /Draft rewrites/);
  assert.match(r.out.replace(/\s+/g, ' '), /\+ - REQ-007: If the user enters a wrong password 5 times, then the system shall lock the account\./);
});

test('--llm without a provider fails clearly and sends nothing', async () => {
  let called = false;
  const r = await cli(['--no-config', 'examples/messy-brd.md', '--llm'], {
    fetchImpl: async () => {
      called = true;
      throw new Error('should not be called');
    },
  });
  assert.equal(r.code, 2);
  assert.match(r.err, /No LLM provider configured/);
  assert.equal(called, false);
});

test('parseArgs handles optional file values and = syntax', () => {
  const o = parseArgs(['docs', '--badge', '--html=r.html', '--svg', 'x.svg', '--max-warnings=3']);
  assert.equal(o.badge, 'reqlint-badge.json');
  assert.equal(o.html, 'r.html');
  assert.equal(o.svg, 'x.svg');
  assert.equal(o.maxWarnings, 3);
  assert.deepEqual(o.patterns, ['docs']);
});
