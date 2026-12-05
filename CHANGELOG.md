# Changelog

## Unreleased

- Add a script-free report section index, keyboard skip link, mobile navigation, print styles, and explicit table header scope.

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Redesigned every visual surface in one visual language. The HTML report leads with the finding on a
  highlighter-yellow band (green when clean), draws each document as an editor minimap with errors and warnings
  marked, ranks the rules that fired and groups findings by kind with the flagged words highlighted.
- The SVG card is now 1200×630 and fills its frame (it used to render small inside an empty white area).
- `stylish` output aligns columns across files, wraps to 80 columns, colours only severities and ends with the
  most common rules. Rule docs show the same layout.
- Markdown report: the finding as the heading, no emoji, hints merged into the finding column.
- Badge JSON uses the reqlint palette (`E5484D`, `F5A524`, `1F9D55`) with an ink label.
- VS Code extension: a 128×128 icon, sentence-case quick-fix titles ("Replace "should" with "shall""),
  diagnostics with the fix on its own line, and commands grouped under the reqlint category.
- Reports embed Schibsted Grotesk and JetBrains Mono (SIL OFL 1.1) so they look the same everywhere.

## [0.1.0] - 2026-12-05

### Added

- `reqlint` CLI (Node.js >= 20, zero runtime dependencies, no build step): `npx reqlint docs/**/*.md`.
- 25 deterministic rules, REQ001–REQ025: vague adjectives, weasel words, subjective terms, unmeasurable performance,
  passive voice without an actor, compound requirements, multiple shalls, escape clauses, universal quantifiers,
  negative requirements, ambiguous pronouns, comparatives without a baseline, missing units, TBD placeholders,
  open-ended lists, optionality mixing, long sentences, missing acceptance criteria, user-story format,
  story size (INVEST), EARS conformance, missing/duplicate IDs, dangling references, and Gherkin structure.
- Plugin rule registry (`rules/*.js`, each exporting `meta` + `check`) and `--rulesdir` for custom rules.
- Parsers for Markdown, plain text, Gherkin `.feature` files and Jira/Linear/Azure DevOps CSV exports.
- `.reqlintrc.json` configuration: `reqlint:recommended` / `reqlint:strict` presets, per-rule severity and options,
  custom word lists, `allowWords`, `ignorePatterns`, `idPattern`, CSV column mapping.
- Inline directives: `reqlint-disable`, `reqlint-enable`, `reqlint-disable-line`, `reqlint-disable-next-line`.
- Output formats: stylish, json (ESLint-compatible), sarif (2.1.0), markdown, github (workflow annotations),
  html (self-contained, strict CSP), svg (share card) and badge (shields.io endpoint JSON).
- `--fix-suggestions` with deterministic hints and draft rewrites. Optional BYOK `--llm` rewrites (Anthropic, OpenAI-compatible, Ollama), off by default and clearly labelled.
- `--max-warnings`, ESLint-style exit codes, `--demo`, `--init`, `--list-rules`, `--print-config`, `--stdin`.
- Composite GitHub Action (`action.yml`) that uploads SARIF to code scanning and writes annotations and a badge.
- VS Code extension (`vscode-extension/`) with live diagnostics and quick fixes.
- Agent Skill (`skill/reqlint/SKILL.md`) for Claude Code, Codex, Cursor and Gemini CLI.
- Example documents (messy BRD, Jira CSV export, Gherkin feature, clean EARS spec) with committed outputs.

[Unreleased]: https://github.com/yashkkapilesh/reqlint/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/yashkkapilesh/reqlint/releases/tag/v0.1.0
