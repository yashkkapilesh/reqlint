#!/usr/bin/env node
// Zero-dependency lint: syntax-checks every JS file, bans dangerous APIs,
// and verifies generated rule docs are current.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['node_modules', '.git', 'output', 'core']);
/** @type {string[]} */
const files = [];
/** @param {string} dir */
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(c|m)?js$/.test(name)) files.push(p);
  }
}
walk(root);

const banned = [/\beval\s*\(/, /\bnew\s+Function\s*\(/, /child_process/, /\bexecSync\b/];
let failed = 0;
for (const f of files) {
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  } catch (err) {
    failed++;
    console.error(`Syntax error in ${relative(root, f)}:\n${/** @type {any} */ (err).stderr}`);
  }
  const rel = relative(root, f);
  if (rel.startsWith('scripts') || rel.startsWith('test')) continue;
  const src = readFileSync(f, 'utf8');
  for (const re of banned) {
    if (re.test(src)) {
      failed++;
      console.error(`Banned API ${re} in ${rel}`);
    }
  }
}
try {
  execFileSync(process.execPath, [join(root, 'scripts', 'gen-rule-docs.js'), '--check'], { stdio: 'inherit' });
} catch {
  failed++;
}
if (failed) {
  console.error(`lint: ${failed} problem(s)`);
  process.exit(1);
}
console.log(`lint: ${files.length} files OK`);
