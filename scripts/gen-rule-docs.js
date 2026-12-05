#!/usr/bin/env node
// Generates docs/rules/<ID>.md and docs/rules/README.md from rule metadata,
// and refreshes the rules table in README.md between <!-- rules:start --> and <!-- rules:end -->.
// Usage: node scripts/gen-rule-docs.js [--check]

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLinter } from '../src/index.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const check = process.argv.includes('--check');
const linter = await createLinter({ useConfigFile: false });
const strict = await createLinter({ useConfigFile: false, preset: 'strict' });
/** @type {string[]} */
const stale = [];

/**
 * @param {string} path
 * @param {string} content
 */
function emit(path, content) {
  const current = existsSync(path) ? readFileSync(path, 'utf8') : null;
  if (current === content) return;
  if (check) stale.push(path);
  else writeFileSync(path, content);
}

const dir = join(root, 'docs', 'rules');
mkdirSync(dir, { recursive: true });

for (const rule of linter.registry.rules) {
  const m = rule.meta;
  const strictSev = ['off', 'warn', 'error'][strict.config.rules.get(m.id)?.severity ?? 0];
  const opts = m.options && Object.keys(m.options).length ? m.options : null;
  const example = (/** @type {string} */ text) => {
    const res = linter.lintText(text, 'example.md');
    const hits = res.messages.filter((x) => x.ruleId === m.id);
    return hits.map((h) => `${h.line}:${h.column}  ${h.severity === 2 ? 'error' : 'warning'}  ${h.message}  ${m.id}${h.hint ? `\n     hint: ${h.hint}` : ''}`).join('\n');
  };
  const bad = m.docs.bad
    .map((b) => `\`\`\`\`markdown\n${b}\n\`\`\`\`\n\nreqlint output:\n\n\`\`\`text\n${example(b)}\n\`\`\``)
    .join('\n\n');
  const good = m.docs.good.map((g) => `\`\`\`\`markdown\n${g}\n\`\`\`\``).join('\n\n');
  const cfg = { rules: { [m.name]: opts ? [m.severity === 'off' ? 'warn' : m.severity, opts] : m.severity === 'off' ? 'warn' : m.severity } };
  const page = `# ${m.id} \`${m.name}\`

${m.description}

| Property | Value |
| --- | --- |
| Category | ${m.category} |
| Severity in \`reqlint:recommended\` | ${m.severity} |
| Severity in \`reqlint:strict\` | ${strictSev} |
| Applies to | ${(m.appliesTo || ['requirement', 'story', 'criterion', 'step', 'title']).join(', ')} |
| Options | ${opts ? `\`${JSON.stringify(opts)}\`` : 'none'} |
${m.strictOptions ? `| Strict options | \`${JSON.stringify(m.strictOptions)}\` |\n` : ''}
## Why

${m.docs.rationale}

## Bad

${bad}

## Good

${good}

## How to fix

${m.docs.fix || 'See the hint printed with `--fix-suggestions`.'}

## Configuration

\`\`\`json
${JSON.stringify(cfg, null, 2)}
\`\`\`

Turn it off for one line or a block:

\`\`\`markdown
<!-- reqlint-disable-next-line ${m.id} -->
<!-- reqlint-disable ${m.name} -->
…
<!-- reqlint-enable ${m.name} -->
\`\`\`
${m.docs.references && m.docs.references.length ? `\n## References\n\n${m.docs.references.map((r) => `- ${r}`).join('\n')}\n` : ''}`;
  emit(join(dir, `${m.id}.md`), page);
}

const tableRows = linter.registry.rules.map((r) => {
  const strictSev = ['off', 'warn', 'error'][strict.config.rules.get(r.meta.id)?.severity ?? 0];
  return `| [${r.meta.id}](docs/rules/${r.meta.id}.md) | \`${r.meta.name}\` | ${r.meta.category} | ${r.meta.severity} | ${strictSev} | ${r.meta.description} |`;
});
const table = ['| ID | Rule | Category | Recommended | Strict | What it catches |', '| --- | --- | --- | --- | --- | --- |', ...tableRows].join('\n');
emit(
  join(dir, 'README.md'),
  `# reqlint rules\n\nGenerated from rule metadata by \`npm run docs\`. Do not edit by hand.\n\n${table.replaceAll('(docs/rules/', '(')}\n`,
);

const readmePath = join(root, 'README.md');
if (existsSync(readmePath)) {
  const readme = readFileSync(readmePath, 'utf8');
  const next = readme.replace(/<!-- rules:start -->[\s\S]*?<!-- rules:end -->/, `<!-- rules:start -->\n${table}\n<!-- rules:end -->`);
  emit(readmePath, next);
}

if (check && stale.length) {
  console.error(`Rule docs are out of date. Run "npm run docs". Stale:\n${stale.map((s) => `  ${s}`).join('\n')}`);
  process.exit(1);
}
if (!check) console.log(`Wrote ${linter.registry.rules.length} rule pages to docs/rules/`);
