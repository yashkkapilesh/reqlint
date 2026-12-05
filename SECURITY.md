# Security Policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| 0.1.x   | Yes       |
| < 0.1   | No        |

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub: open the repository's
**Security** tab and choose **Report a vulnerability** (private vulnerability reporting).
Do not open a public issue for security problems.

We aim to acknowledge reports within **3 business days**. We aim to ship a fix or mitigation
for confirmed high-severity issues within **30 days**, and we will credit reporters unless you
ask us not to.

## Scope

In scope:

- The `reqlint` CLI and library (`bin/`, `src/`, `rules/`)
- The GitHub Action (`action.yml`)
- The VS Code extension (`vscode-extension/`)
- Generated reports (HTML, SVG, SARIF, Markdown, JSON)

Out of scope: vulnerabilities in third-party LLM providers, GitHub itself, or VS Code.

## Threat model (local-first)

reqlint treats every input document as **untrusted**:

- No `eval`, `new Function`, child processes or shell commands are used by the engine (enforced by `npm run lint`).
- Input files are size-capped (`maxFileSize`, default 5 MB; stdin 10 MB; config 1 MB).
- All user-derived text in HTML and SVG output is escaped. HTML reports carry a strict
  Content-Security-Policy (`default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:`) and contain no scripts.
  Fonts are embedded as data URIs; neither HTML nor SVG output loads anything from the network.
- Markdown reports escape HTML and table syntax. GitHub annotations escape workflow-command metacharacters.
- Configuration is JSON only. Config files cannot load code. Custom rules are JavaScript and only load
  through the explicit `--rulesdir` flag (or the Action's `rulesdir` input). Never point `--rulesdir` at
  untrusted code, for example a directory changed in a pull request from a fork.
- The GitHub Action passes inputs through environment variables, never by interpolating them into shell
  scripts, and needs only `contents: read` plus `security-events: write` for SARIF upload.

**Network:** reqlint makes no network requests unless you pass `--llm`. With `--llm`, it sends only the
flagged requirement lines and their rule messages to the provider you configured via environment
variables. HTTPS is required for remote providers (plain HTTP only for `localhost`), requests time out
after 30 seconds, and API keys are read from the environment and never logged or written to disk.
