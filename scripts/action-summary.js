#!/usr/bin/env node
// Used by action.yml: prints "errors=N" and "warnings=N" (GITHUB_OUTPUT format) from a SARIF file.
import { existsSync, readFileSync } from 'node:fs';

const file = process.argv[2];
let errors = 0;
let warnings = 0;
if (file && existsSync(file)) {
  const log = JSON.parse(readFileSync(file, 'utf8'));
  for (const run of log.runs || []) {
    for (const r of run.results || []) {
      if (r.level === 'error') errors++;
      else warnings++;
    }
  }
}
process.stdout.write(`errors=${errors}\nwarnings=${warnings}\n`);
