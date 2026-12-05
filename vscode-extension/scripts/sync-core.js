// Copies the reqlint core engine (src/, rules/) into vscode-extension/core/ so the
// packaged .vsix is self-contained with zero runtime dependencies.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ext = path.join(__dirname, '..');
const root = path.join(ext, '..');
const dest = path.join(ext, 'core');
fs.rmSync(dest, { recursive: true, force: true });
for (const dir of ['src', 'rules']) {
  fs.cpSync(path.join(root, dir), path.join(dest, dir), { recursive: true });
}
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
fs.writeFileSync(path.join(dest, 'package.json'), JSON.stringify({ name: 'reqlint-core', version: pkg.version, type: 'module', private: true }, null, 2));
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(ext, 'LICENSE'));
console.log(`Synced reqlint core ${pkg.version} into ${path.relative(root, dest)}`);
