#!/usr/bin/env node
// Regenerates examples/output/* by running the real CLI on the example documents.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from '../src/cli.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'examples', 'output');
mkdirSync(out, { recursive: true });
process.chdir(root);

/**
 * @param {string[]} args
 * @param {string} [file]
 */
async function cli(args, file) {
  let text = '';
  const code = await run(args, { stdout: (s) => (text += s), stderr: () => {}, cwd: root, isTTY: false, env: {} });
  if (file) writeFileSync(join(out, file), text);
  return code;
}

const inputs = ['examples/messy-brd.md', 'examples/jira-export.csv', 'examples/checkout.feature', 'examples/clean-ears-spec.md'];
const base = ['--no-config'];
await cli([...base, ...inputs, '--fix-suggestions'], 'all-stylish.txt');
await cli([...base, ...inputs, '-f', 'json'], 'all.json');
await cli([...base, ...inputs, '-f', 'sarif'], 'all.sarif');
await cli([...base, ...inputs, '-f', 'markdown'], 'all.md');
await cli([...base, ...inputs, '-f', 'github'], 'all-github.txt');
await cli([...base, ...inputs, '-f', 'html'], 'report.html');
await cli([...base, ...inputs, '-f', 'svg'], 'card.svg');
await cli([...base, 'examples/messy-brd.md', '-f', 'badge'], 'messy-brd-badge.json');
await cli([...base, 'examples/messy-brd.md', '-f', 'html'], 'messy-brd-report.html');
await cli([...base, 'examples/jira-export.csv', '-f', 'markdown'], 'jira-export.md');
await cli([...base, 'examples/clean-ears-spec.md', '--preset', 'strict'], 'clean-ears-spec-strict.txt');
await cli([...base, 'examples/clean-ears-spec.md', '-f', 'badge'], 'clean-ears-spec-badge.json');
await cli([...base, 'examples/clean-ears-spec.md', '-f', 'svg'], 'clean-ears-spec-card.svg');
console.log('examples/output regenerated');
