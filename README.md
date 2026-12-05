# reqlint

**ESLint for requirements.** For BAs, POs and anyone else who writes user stories, BRDs and specs. reqlint catches vague words ("fast", "user-friendly"), missing acceptance criteria, compound stories and untestable "shall"s before they reach a sprint, and it runs in CI like any other linter.

![reqlint share card: 66 problems in 3 of 4 files, with a minimap of each document marking errors and warnings](examples/output/card.svg)

[![CI](https://github.com/yashkkapilesh/reqlint/actions/workflows/ci.yml/badge.svg)](https://github.com/yashkkapilesh/reqlint/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![reqlint](https://img.shields.io/badge/reqlint-0%20errors%2C%200%20warnings-1F9D55?labelColor=111111)](examples/clean-ears-spec.md)

## What's New

**v0.1.0 (2026-12-05): first release.** 25 deterministic rules (EARS / INCOSE style), Markdown + Gherkin + Jira CSV input, stylish/JSON/SARIF/Markdown/GitHub/HTML/SVG output, a GitHub Action that puts findings inline on PRs, a VS Code extension with quick fixes, and an Agent Skill. See the [CHANGELOG](CHANGELOG.md).

## Quickstart

```bash
# lint your specs (Node.js >= 20, zero dependencies)
npx reqlint "docs/**/*.md"

# gate CI: fail on any error or warning
npx reqlint "docs/**/*.md" "specs/**/*.feature" exports/jira.csv --max-warnings 0
```

From source:

```bash
git clone https://github.com/yashkkapilesh/reqlint.git
cd reqlint
node bin/reqlint.js examples/messy-brd.md      # nothing to install
npm test
```

## Keyless demo

No API key, no account, no network:

```bash
npx reqlint --demo
```

This lints the bundled [messy BRD](examples/messy-brd.md), [Jira CSV export](examples/jira-export.csv), [Gherkin feature](examples/checkout.feature) and [clean EARS spec](examples/clean-ears-spec.md). All generated outputs are committed in [`examples/output/`](examples/output/): [HTML report](examples/output/report.html), [SVG card](examples/output/card.svg), [SARIF](examples/output/all.sarif), [JSON](examples/output/all.json), [Markdown](examples/output/all.md) and [GitHub annotations](examples/output/all-github.txt).

## Sample output

Real output of `npx reqlint examples/messy-brd.md --fix-suggestions` (excerpt). Columns line up across files, everything fits in 80 columns, and colour is used only for `error` and `warning` (`NO_COLOR` turns it off):

```text
examples/messy-brd.md                                     16 errors, 25 warnings
  3:30    error    Placeholder "TBD" marks an unresolved decision         REQ014
          hint     Resolve the value now, or track it in an open-questions log
                   with an owner and a due date.
  8:20    error    Link to missing anchor "#glossary"                     REQ024
          hint     Update the reference to an existing ID/section, or lint the
                   file that defines it in the same run.
  12:32   error    "fast" has no measurable bound                         REQ004
          hint     Replace "fast": state a bound (e.g. "within 200 ms at the
                   95th percentile").
  12:41   warning  Subjective term "user-friendly" cannot be tested       REQ003
          hint     Replace "user-friendly": replace with an observable criterion
                   (e.g. "90% of first-time users complete sign-up without
                   help").
  13:54   warning  Compound requirement: "and charge" joins a second      REQ006
                   behaviour
          hint     Split into two requirements: "The system shall validate the
                   card number." and "The system shall charge the customer."
  14:21   warning  Passive "shall be generated" does not name the actor   REQ005
          hint     Name who or what does it, e.g. "The system shall generate
                   invoices as appropriate."
  14:40   error    Escape clause "as appropriate" makes the requirement   REQ008
                   optional
  ...

  Draft rewrites (deterministic, review before applying)
  line 18  - - REQ-007: The system shall lock the account if the user enters a
             wrong password 5 times.
           + - REQ-007: If the user enters a wrong password 5 times, then the
             system shall lock the account.
  line 22  - - REQ-009: Data shall be encrypted if possible, as described in
             section 7.
           + - REQ-009: Data shall be encrypted as described in section 7.

✖ 41 problems (16 errors, 25 warnings)

  Most common
    4  REQ009  universal-quantifier
    3  REQ001  vague-adjective
    3  REQ003  subjective-terms
    3  REQ004  unmeasurable-performance
    3  REQ024  dangling-reference
```

And the [clean EARS spec](examples/clean-ears-spec.md), even under `--preset strict`:

```text
✔ 0 errors, 0 warnings in 1 file
  10 requirements, 1 user story, 1 acceptance criterion and 1 scenario passed
  every enabled rule.
```

The HTML report (`--html`) leads with the finding, draws every document as an editor minimap with the problems highlighted, ranks the rules that fired, then lists each finding with the flagged words marked and the fix in plain words. Open the [example report](examples/output/report.html).

![reqlint HTML report: a yellow band with the finding and key figures, then a minimap of each document next to the most common rules](docs/images/report.png)

## Why not ChatPRD, Copilot, or "just ask an LLM"?

AI writing assistants such as ChatPRD, Notion AI and Copilot are great for drafting. They are poor gatekeepers: the same spec gets different feedback on every run, nobody can configure what "good" means for their team, and the review lives in a chat window instead of the pull request. Research tools like Dovetail analyse interviews, not specs. reqlint is the boring, reliable half: **deterministic rules** you can version in `.reqlintrc.json`, run on every PR, gate with exit codes, and show as a badge. It is the same workflow engineers already trust with ESLint. If you want AI rewrites, `--llm` adds them on top with your own key, clearly labelled, and only when you ask.

## How scoring works

There is no opaque score. Each finding comes from a rule with an ID, a severity and a docs page that shows bad and good examples. A spec passes when it has **0 errors** and no more warnings than your `--max-warnings` budget. That is what the badge shows. Presets: `reqlint:recommended` (default) and `reqlint:strict` (every rule is an error, with tighter limits).

<!-- rules:start -->
| ID | Rule | Category | Recommended | Strict | What it catches |
| --- | --- | --- | --- | --- | --- |
| [REQ001](docs/rules/REQ001.md) | `vague-adjective` | ambiguity | warn | error | Flags vague adjectives and adverbs (robust, adequate, scalable, several) that cannot be verified. |
| [REQ002](docs/rules/REQ002.md) | `weasel-words` | ambiguity | warn | error | Flags weasel words (usually, generally, ideally, typically) that make a requirement optional or vague. |
| [REQ003](docs/rules/REQ003.md) | `subjective-terms` | ambiguity | warn | error | Flags subjective quality words (user-friendly, intuitive, easy, seamless) that need an observable criterion. |
| [REQ004](docs/rules/REQ004.md) | `unmeasurable-performance` | verifiability | error | error | Flags performance words (fast, quickly, real-time, responsive) used without any number. |
| [REQ005](docs/rules/REQ005.md) | `passive-no-actor` | clarity | warn | error | Flags passive requirements ("shall be validated") that never say who or what performs the action. |
| [REQ006](docs/rules/REQ006.md) | `compound-requirement` | singularity | warn | error | Flags requirements where "and"/"or" joins two separate behaviours, and the ambiguous "and/or". |
| [REQ007](docs/rules/REQ007.md) | `multiple-shall` | singularity | error | error | Flags a single requirement that contains more than one shall/must/should. |
| [REQ008](docs/rules/REQ008.md) | `escape-clause` | verifiability | error | error | Flags escape clauses (if possible, as appropriate, where feasible, best effort) that make a requirement optional. |
| [REQ009](docs/rules/REQ009.md) | `universal-quantifier` | verifiability | warn | error | Flags universal quantifiers (all, always, never, every, any, 100%) that are impossible to verify exhaustively. |
| [REQ010](docs/rules/REQ010.md) | `negative-requirement` | verifiability | warn | error | Flags negative requirements ("shall not", "cannot") that describe what the system must not do. |
| [REQ011](docs/rules/REQ011.md) | `ambiguous-pronoun` | clarity | warn | error | Flags pronouns (it, they, this) whose referent is unclear. |
| [REQ012](docs/rules/REQ012.md) | `comparative-without-baseline` | verifiability | warn | error | Flags comparatives and optimisation goals (faster, better, improved, minimise) with no baseline or target. |
| [REQ013](docs/rules/REQ013.md) | `missing-unit` | verifiability | warn | error | Flags numeric limits ("within 2", "up to 500") that have no unit of measure. |
| [REQ014](docs/rules/REQ014.md) | `tbd-placeholder` | completeness | error | error | Flags placeholders (TBD, TBC, TODO, ???, "to be confirmed", [insert …]) anywhere in the document. |
| [REQ015](docs/rules/REQ015.md) | `open-ended-list` | completeness | warn | error | Flags open-ended lists (etc., and so on, such as, including but not limited to). |
| [REQ016](docs/rules/REQ016.md) | `optionality-mixing` | clarity | warn | error | Flags weak modals (should, may, could, might) in normative requirements, especially when mixed with shall/must. |
| [REQ017](docs/rules/REQ017.md) | `long-sentence` | clarity | warn | error | Flags sentences longer than a word limit (default 35, strict 25). |
| [REQ018](docs/rules/REQ018.md) | `missing-acceptance-criteria` | stories | error | error | Flags user stories that have no acceptance criteria or Given/When/Then scenarios. |
| [REQ019](docs/rules/REQ019.md) | `user-story-format` | stories | warn | error | Checks stories follow "As a <role>, I want <goal>, so that <benefit>". |
| [REQ020](docs/rules/REQ020.md) | `story-too-big` | stories | warn | error | INVEST "small" heuristics: too many acceptance criteria or scenarios, too many "and"s in the goal, or a very long story. |
| [REQ021](docs/rules/REQ021.md) | `ears-conformance` | structure | warn | error | Checks "shall" statements match an EARS pattern: ubiquitous, event (When), state (While), unwanted (If … then) or optional (Where). |
| [REQ022](docs/rules/REQ022.md) | `missing-id` | traceability | warn | error | Flags requirements without a unique ID (REQ-001, FR-12, NFR-3) in documents that use IDs. |
| [REQ023](docs/rules/REQ023.md) | `duplicate-id` | traceability | error | error | Flags requirement IDs that are defined more than once across all linted files. |
| [REQ024](docs/rules/REQ024.md) | `dangling-reference` | traceability | error | error | Flags references to requirement IDs, numbered sections or #anchors that do not exist. |
| [REQ025](docs/rules/REQ025.md) | `gherkin-structure` | structure | error | error | Checks Given/When/Then scenarios: steps in order, a When and a Then present, no leading And/But, Background only uses Given. |
<!-- rules:end -->

### What counts as a requirement?

reqlint does not lint every sentence. It finds requirement-bearing text:

| Source | Counted as |
| --- | --- |
| A sentence or list item containing **shall / must / is required to** | requirement |
| Anything starting with an ID (`REQ-001:`, `FR-12`, `NFR-3`, `PAY-7`, Jira-style `ABC-123`) | requirement (and an ID definition) |
| List items, and sentences with should/will/may, under a heading matching *Requirements, Acceptance, Criteria, Constraints, Specification, NFR, Business rules…* | requirement |
| Table rows with an ID cell or a modal verb | requirement |
| `As a … I want … so that …` paragraphs, list items or headings (`### Story: …`, `### US-12 …`) | user story |
| Items after an `Acceptance criteria:` label or heading inside a story | acceptance criterion |
| `Given / When / Then` lines, ```` ```gherkin ```` fences and `.feature` files | Gherkin scenario steps |
| CSV rows: Summary (title), Description (prose), Acceptance Criteria (criteria), Issue key (ID), Issue Type (Story → story rules) | per column |

Code blocks, front matter and HTML comments are skipped. Tune detection with `idPattern` and `sectionPattern`.

## Configuration

Create one with `npx reqlint --init`, or write `.reqlintrc.json` (discovered by walking up from the current directory):

```json
{
  "extends": "reqlint:recommended",
  "rules": {
    "REQ021": "warn",
    "long-sentence": ["warn", { "maxWords": 30 }],
    "missing-id": ["error", { "onlyIfDocumentUsesIds": true }],
    "dangling-reference": ["error", { "ignore": ["JIRA-*"] }],
    "negative-requirement": "off"
  },
  "words": { "vague": ["snappy"], "subjective": ["delightful"] },
  "allowWords": ["normal"],
  "ignorePatterns": ["docs/archive/**"],
  "idPattern": "\\b(?:REQ|NFR|PAY)-\\d+\\b",
  "csv": { "summary": ["Summary"], "description": ["Description"], "acceptanceCriteria": ["Acceptance Criteria"] }
}
```

- `extends`: `reqlint:recommended`, `reqlint:strict`, or relative `.json` files (config is JSON only and never runs code).
- `rules`: by ID or name; `"off" | "warn" | "error"` or `[severity, options]`. Each rule's options are listed on its docs page.
- `words` / `allowWords`: extend or prune the built-in lists (`vague`, `weasel`, `subjective`, `performance`, `escape`, `quantifiers`, `openEnded`).
- Inline comments:

```markdown
<!-- reqlint-disable-next-line REQ014 -- tracked in OPS-12 -->
- REQ-011: The maximum upload size shall be TBD.

<!-- reqlint-disable weasel-words, REQ009 -->
…
<!-- reqlint-enable -->
```

In `.feature`, `.txt` and `.csv` files you can also write `# reqlint-disable-next-line REQ001`.

## CLI reference

```text
reqlint [options] [file|dir|glob ...]
  -f, --format <name>       stylish | json | sarif | markdown | github | html | svg | badge
  -o, --output-file <path>  write the report to a file
      --fix-suggestions     deterministic rewrite hints + draft rewrites
      --html [file] --svg [file] --sarif [file] --badge [file] --md-report <file>   extra outputs
      --max-warnings <n>    exit 1 when warnings exceed n
      --preset <name>       recommended | strict
      --rule <ID:severity>  e.g. --rule REQ021:off
      --rulesdir <dir>      load custom rules (JavaScript)
      --llm                 optional BYOK rewrites (see Privacy)
      --demo | --init | --list-rules | --print-config | --stdin
```

Exit codes follow ESLint: `0` = no errors and warnings within budget, `1` = lint errors or too many warnings, `2` = configuration or usage error.

### Badge

`--badge` writes a [shields.io endpoint](https://shields.io/badges/endpoint-badge) JSON file:

```json
{"schemaVersion":1,"label":"reqlint","message":"0 errors, 0 warnings","color":"1F9D55","labelColor":"111111"}
```

Commit it, or publish it from CI, and add the badge to your spec repo:

```markdown
![reqlint](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/<you>/<repo>/main/reqlint-badge.json)
```

The badge uses the reqlint palette: an ink label, then green (`1F9D55`) when clean, amber (`F5A524`) for warnings only and red (`E5484D`) for errors. reqlint also prints a static badge URL, e.g. `https://img.shields.io/badge/reqlint-0%20errors%2C%200%20warnings-1F9D55?labelColor=111111`.

## GitHub Action

The Action uploads SARIF to GitHub code scanning, so findings appear **inline on pull requests**. It also writes workflow annotations, a job summary and an optional badge.

```yaml
name: reqlint
on: [pull_request]
permissions:
  contents: read
  security-events: write
jobs:
  reqlint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
      - uses: yashkkapilesh/reqlint@v0.1.0
        with:
          files: |
            docs/**/*.md
            specs/**/*.feature
          max-warnings: 0
          badge-file: reqlint-badge.json
```

Inputs: `files`, `config`, `preset`, `max-warnings`, `annotations`, `sarif-file`, `upload-sarif`, `badge-file`, `html-file`, `step-summary`, `rulesdir`, `fail-on-error`, `node-version`. Outputs: `errors`, `warnings`, `exit-code`, `sarif-file`. Full example: [`examples/github-workflow.yml`](examples/github-workflow.yml).

## VS Code extension

[`vscode-extension/`](vscode-extension/) gives live diagnostics as you type, hover hints, and quick fixes: apply the deterministic rewrite, disable the rule for one line, or open the rule docs. It runs the same engine in-process with no network. Build it with `cd vscode-extension && npm run sync-core && npx @vscode/vsce package --no-dependencies`. See its [README](vscode-extension/README.md).

## Use it from AI agents (Agent Skill)

[`skill/reqlint/SKILL.md`](skill/reqlint/SKILL.md) tells an agent to run the deterministic CLI first and then add reviewer commentary and EARS rewrites on top. If Node is unavailable, it falls back to applying the rules by hand.

| Harness | Install |
| --- | --- |
| Claude Code | `cp -r skill/reqlint ~/.claude/skills/` |
| Codex CLI | Reference `skill/reqlint/SKILL.md` from your `AGENTS.md` |
| Cursor | Add `skill/reqlint/SKILL.md` as a project rule (`.cursor/rules/reqlint.mdc`) |
| Gemini CLI | Reference `skill/reqlint/SKILL.md` from your `GEMINI.md` |

## Library API

```js
import { createLinter, getFormatter } from 'reqlint';

const linter = await createLinter({ cwd: process.cwd() }); // reads .reqlintrc.json if present
const result = linter.lintText('- The API shall be fast.', 'spec.md');
console.log(result.messages); // [{ ruleId: 'REQ004', line: 1, column: 20, message: '"fast" has no measurable bound', hint: … }]
console.log(getFormatter('sarif')([result], { cwd: process.cwd(), version: '0.1.0', rules: linter.registry.rules, sources: new Map() }));
```

## Privacy

- **Local-first.** reqlint reads your files, applies regex and counting rules, and writes reports. No telemetry, no login, and no network calls by default. The VS Code extension and the GitHub Action never call an LLM.
- **`--llm` is opt-in.** Only when you pass `--llm` does reqlint send anything off the machine, and then only the **flagged requirement lines and their rule messages** (never whole files, file paths or other content). Text goes to the provider you select through environment variables:
  - `ANTHROPIC_API_KEY` (default model `claude-sonnet-5-5`, override with `REQLINT_LLM_MODEL`)
  - `OPENAI_API_KEY` + `OPENAI_MODEL` (+ optional `OPENAI_BASE_URL` for any OpenAI-compatible endpoint)
  - `OLLAMA_HOST` + `OLLAMA_MODEL` for fully local models

  reqlint prints how many lines it is sending and to which host before it sends them. Results are labelled *AI-generated, NOT deterministic*. Keys are read from the environment only and never logged or written. HTTPS is required for remote endpoints, and requests time out after 30 seconds.
- Reports are self-contained. HTML uses a strict Content-Security-Policy and contains no scripts; the HTML report and the 1200×630 SVG card embed their fonts and load nothing from the network. See [SECURITY.md](SECURITY.md).

## Roadmap

- [ ] Glossary checks: undefined terms and synonyms used inconsistently
- [ ] Conflict detection between requirements (contradicting numbers or modals)
- [ ] Implementation-leak rule ("use a dropdown") and a requirement-smell score per document
- [ ] Confluence / Google Docs export ingestion, DOCX via an optional converter
- [ ] `--fix` to apply safe rewrites in place
- [ ] Language packs (DE, FR, ES word lists)
- [ ] VS Code Marketplace and Open VSX release

## Contributing

Rules are plugins: one file in `rules/` exporting `meta` (with bad/good examples, which are tested automatically) and `check()`. See [CONTRIBUTING.md](CONTRIBUTING.md) to add a rule, word list or input format, and the [example custom rule](examples/custom-rules/no-internal-jargon.js) for company-specific checks loaded with `--rulesdir`. To record a terminal demo, run [vhs](https://github.com/charmbracelet/vhs) on [`docs/demo.tape`](docs/demo.tape). After changing a formatter, run `npm run examples` to regenerate `examples/output/`. Please read the [Code of Conduct](CODE_OF_CONDUCT.md).

## Part of the PM tools family

Local-first, deterministic, MIT-licensed tools for product people:

- [momtest-lint](https://github.com/yashkkapilesh/momtest-lint): grades the interviewer, not the interview: a deterministic Interviewer Score for customer-interview transcripts
- [contradiction-miner](https://github.com/yashkkapilesh/contradiction-miner): research synthesis that surfaces disagreement (tensions backed by verified quotes) instead of averaging it away
- [pulse](https://github.com/yashkkapilesh/pulse): what the internet said about your product in the last 30 days, as a weekly digest
- [churn-autopsy](https://github.com/yashkkapilesh/churn-autopsy): a cause-of-death certificate and coroner's report for every customer you lost
- [interview-copilot](https://github.com/yashkkapilesh/interview-copilot): a quiet Chrome side-panel co-pilot for live interviews, with a coverage heatmap
- [prdroast](https://github.com/yashkkapilesh/prdroast): roast my PRD: a deterministic 12-dimension critic with a shareable score card
- [reqlint](https://github.com/yashkkapilesh/reqlint): **this repo**
- [spec-bridge](https://github.com/yashkkapilesh/spec-bridge): compiles a PRD into GitHub Spec Kit / OpenSpec specs with EARS criteria and a gap report
- [receipts](https://github.com/yashkkapilesh/receipts): an evidence-graded PRD: every claim tagged Evidence / Assumption / Opinion and linked to its source
- [edge-oracle](https://github.com/yashkkapilesh/edge-oracle): the unhappy-path generator: turns a user story into a ranked edge-case matrix and Gherkin
- [rice-calibrate](https://github.com/yashkkapilesh/rice-calibrate): a forecasting score for PMs
- [hippo-detector](https://github.com/yashkkapilesh/hippo-detector): roadmap provenance for PMs and product ops: tags every roadmap item by where it came from (customer evidence, product data, exec request, competitor parity, tech debt, unknown) with a confidence and the reason, then prints your Roadmap DNA: '38% HiPPO'
- [roadmap-timemachine](https://github.com/yashkkapilesh/roadmap-timemachine): churn analytics for roadmaps
- [statusd](https://github.com/yashkkapilesh/statusd): cross-tool status diffs for PMs and TPMs
- [trace-graph](https://github.com/yashkkapilesh/trace-graph): why does this feature exist?
- [premortem](https://github.com/yashkkapilesh/premortem): a red-team panel for product bets
- [spec-drift](https://github.com/yashkkapilesh/spec-drift): did we build what we specified?
- [decision-ledger](https://github.com/yashkkapilesh/decision-ledger): product decisions vanish into Slack
- [meeting-receipt](https://github.com/yashkkapilesh/meeting-receipt): the cost and outcome of every meeting
- [launch-gate](https://github.com/yashkkapilesh/launch-gate): launch readiness in CI
- [alignment-radar](https://github.com/yashkkapilesh/alignment-radar): do we actually agree?
- [exec-lens](https://github.com/yashkkapilesh/exec-lens): read any PRD or spec through three lenses: a 3-line exec brief, a sales FAQ and a legal/risk view, each line linked to its source paragraph
- [ab-sanity](https://github.com/yashkkapilesh/ab-sanity): would your A/B test survive a stats reviewer?
- [metric-tree](https://github.com/yashkkapilesh/metric-tree): north-star decomposition for PMs
- [post-launch-review](https://github.com/yashkkapilesh/post-launch-review): the post-launch review nobody runs, in one command
- [track-audit](https://github.com/yashkkapilesh/track-audit): tracking plan vs code
- [uat-runner](https://github.com/yashkkapilesh/uat-runner): from acceptance criteria to a recorded UAT run
- [screen2process](https://github.com/yashkkapilesh/screen2process): as-is processes from screen recordings and click logs
- [rules-archaeologist](https://github.com/yashkkapilesh/rules-archaeologist): business rules dug out of legacy code
- [change-impact](https://github.com/yashkkapilesh/change-impact): diff two versions of a BRD or PRD and see which Jira/Linear stories, tests and API endpoints the change reaches
- [pm-wrapped](https://github.com/yashkkapilesh/pm-wrapped): your year in product as eight bold story cards
- [pm-bench](https://github.com/yashkkapilesh/pm-bench): an open benchmark of LLMs on real PM work: 100 tasks across PRD critique, prioritisation, synthesis faithfulness, metric reasoning and requirement quality
- [product-sense-daily](https://github.com/yashkkapilesh/product-sense-daily): a daily product-sense puzzle for PMs
- [pm-interview-gym](https://github.com/yashkkapilesh/pm-interview-gym): mock PM interviews scored like a boxing judge
- [product-md](https://github.com/yashkkapilesh/product-md): product.md: an open standard for a /product/ folder (product, personas, metrics, strategy, decisions) that every agent and PM tool can read

If reqlint saves you a review cycle, please consider giving it a star. It helps other BAs and POs find it.

## License

[MIT](LICENSE) © 2026 yashkkapilesh

The HTML report and SVG card embed [Schibsted Grotesk](src/assets/fonts/OFL-SchibstedGrotesk.txt) and [JetBrains Mono](src/assets/fonts/OFL-JetBrainsMono.txt) (subset WOFF2 in `src/assets/fonts/`), both under the SIL Open Font License 1.1.
