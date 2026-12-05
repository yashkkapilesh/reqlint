# Contributing to reqlint

Thanks for helping make specs better. Contributions of all sizes are welcome: new rules, better word
lists, parser fixes, docs and examples.

## Development setup

```bash
git clone https://github.com/yashkkapilesh/reqlint.git
cd reqlint
node --version          # >= 20
npm test                # node --test, no install needed (zero dependencies)
npm run lint            # syntax check, banned-API check, rule docs up to date
npm run demo            # lint the bundled examples
```

There is nothing to install: reqlint has zero runtime and zero dev dependencies.

## Project layout

| Path | What |
| --- | --- |
| `bin/reqlint.js` | CLI entry |
| `src/cli.js` | argument parsing, outputs, exit codes |
| `src/engine.js` | runs rules, collects messages, cross-file project context |
| `src/parsers/` | Markdown/text, Gherkin, CSV → the lint model (units, stories, scenarios, IDs) |
| `src/config.js` | `.reqlintrc.json`, presets, overrides |
| `src/formatters/` | stylish, json, sarif, markdown, github, html, svg, badge |
| `src/words.js` | built-in word lists and hints |
| `rules/` | one file per rule |
| `docs/rules/` | generated rule pages (`npm run docs`) |
| `vscode-extension/` | VS Code extension |
| `skill/reqlint/` | Agent Skill |

## Adding a rule

1. Create `rules/<rule-name>.js`. Use the next free ID (`REQ026`, …). Custom or company rules should use
   their own prefix (`ACME001`) and live in a directory loaded with `--rulesdir`.
2. Export `meta` and `check`:

```js
/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ026',
  name: 'my-new-rule',            // kebab-case, unique
  category: 'clarity',
  description: 'One line shown in --list-rules and docs.',
  severity: 'warn',               // default in reqlint:recommended (off | warn | error)
  strictSeverity: 'error',        // optional, default "error" in reqlint:strict
  appliesTo: ['requirement'],     // requirement | story | criterion | step | title
  options: { max: 3 },            // optional defaults, overridable in .reqlintrc.json
  docs: {
    rationale: 'Why this matters.',
    bad: ['- The system shall …'],   // must trigger the rule (tested!)
    good: ['- The system shall …'],  // must NOT trigger the rule (tested!)
    fix: 'How to fix it.',
    references: ['INCOSE GtWR R…'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {          // units of the kinds in meta.appliesTo
    const i = unit.clean.indexOf('foo');         // unit.clean has requirement IDs blanked out
    if (i !== -1) context.report({ unit, index: i, length: 3, message: '…', hint: '…' });
  }
}
```

3. Keep it deterministic: regexes and counting only, no network and no randomness.
4. Add a `fix: { index, length, text }` to `report()` only when the rewrite is safe and mechanical.
5. Run `npm run docs` to generate `docs/rules/<ID>.md` and refresh the README table.
6. Run `npm test`. The test suite automatically checks every rule's `bad` and `good` examples.

Helpers for rule authors live in `src/rule-utils.js` (verb lists, participle → base form, deletion spans)
and `src/text.js` (term matching, sentence splitting). See `examples/custom-rules/no-internal-jargon.js`
for a complete external rule.

## Adding words

Word lists live in `src/words.js`, as term → hint. Hints must be concrete and suggest a measurable
replacement. Teams can also extend lists per project with `"words"` in `.reqlintrc.json`.

## Adding an input format

Add a parser in `src/parsers/` that feeds a `DocumentBuilder`: call `addUnit`, `startStory`, `step`,
`define` and `prose`. Register the file extension in `src/parsers/index.js`.

## Pull requests

- One topic per PR, with tests.
- `npm test` and `npm run lint` must pass. CI runs them on Node 20 and 22.
- Update `CHANGELOG.md` under "Unreleased".
- By contributing you agree your work is released under the MIT License and you follow the
  [Code of Conduct](CODE_OF_CONDUCT.md).
