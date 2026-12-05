#!/usr/bin/env node
import { run } from '../src/cli.js';

run(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (err) => {
    process.stderr.write(`reqlint: ${err && err.stack ? err.stack : err}\n`);
    process.exitCode = 2;
  },
);
