# reqlint for VS Code

**ESLint for requirements, inside your editor.** Live diagnostics and one-click quick fixes for user stories, BRDs and specs written in Markdown, plain text, Gherkin `.feature` files and Jira/Linear CSV exports.

It runs the same deterministic [reqlint](https://github.com/yashkkapilesh/reqlint) engine as the CLI and GitHub Action, in-process. No network calls, no telemetry, no API key.

## Features

- **Live diagnostics** for all 25 reqlint rules (vague adjectives, escape clauses, missing acceptance criteria, EARS conformance, duplicate IDs, Gherkin order and more), debounced while you type or on save.
- **Hover** shows the finding as one sentence and, on the next line, how to fix it. The rule code links to the rule's docs page.
- **Quick fixes**, titled by what they change:
  - `Remove "if possible"`, `Replace "should" with "shall"`, or `Rewrite as "When Y, the app shall X"` where reqlint has a deterministic rewrite
  - `Disable REQ008 (escape-clause) for this line` inserts `<!-- reqlint-disable-next-line REQ008 -->` (or `# …` in `.feature` files)
  - `Show documentation for REQ008 (escape-clause)`
- Respects your `.reqlintrc.json` (nearest one walking up from the file), including custom word lists, presets and inline disable comments.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `reqlint.enable` | `true` | Turn diagnostics on or off |
| `reqlint.run` | `onType` | `onType` (debounced 300 ms) or `onSave` |
| `reqlint.preset` | `""` | Force `recommended` or `strict`; empty uses `.reqlintrc.json` |
| `reqlint.languages` | markdown, plaintext, feature, gherkin, csv | Language IDs to lint |

## Build and package (vsce)

The extension has **zero runtime dependencies**: `npm run sync-core` copies the core engine (`../src`, `../rules`) into `core/`, and the packaged `.vsix` contains everything.

```bash
cd vscode-extension
npm run sync-core                                  # copy the engine into ./core
npx @vscode/vsce package --no-dependencies         # produces reqlint-vscode-0.1.0.vsix
code --install-extension reqlint-vscode-0.1.0.vsix
```

`npm run package` does both steps. To develop, open the repo in VS Code and press F5 with "Run Extension" (the extension falls back to `../src` when `core/` has not been synced).

The 128×128 `icon.png` (a requirements page drawn as an editor minimap, with one error and one warning mark) is rendered from `scripts/icon.svg` by `npm run icon`, which needs Playwright with Chromium on your machine.

## Privacy

Everything runs locally inside the VS Code extension host. The extension never makes network requests. The optional `--llm` rewrite feature exists only in the CLI.
