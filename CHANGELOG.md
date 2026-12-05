# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
