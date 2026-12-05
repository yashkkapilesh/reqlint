# reqlint rules

Generated from rule metadata by `npm run docs`. Do not edit by hand.

| ID | Rule | Category | Recommended | Strict | What it catches |
| --- | --- | --- | --- | --- | --- |
| [REQ001](REQ001.md) | `vague-adjective` | ambiguity | warn | error | Flags vague adjectives and adverbs (robust, adequate, scalable, several) that cannot be verified. |
| [REQ002](REQ002.md) | `weasel-words` | ambiguity | warn | error | Flags weasel words (usually, generally, ideally, typically) that make a requirement optional or vague. |
| [REQ003](REQ003.md) | `subjective-terms` | ambiguity | warn | error | Flags subjective quality words (user-friendly, intuitive, easy, seamless) that need an observable criterion. |
| [REQ004](REQ004.md) | `unmeasurable-performance` | verifiability | error | error | Flags performance words (fast, quickly, real-time, responsive) used without any number. |
| [REQ005](REQ005.md) | `passive-no-actor` | clarity | warn | error | Flags passive requirements ("shall be validated") that never say who or what performs the action. |
| [REQ006](REQ006.md) | `compound-requirement` | singularity | warn | error | Flags requirements where "and"/"or" joins two separate behaviours, and the ambiguous "and/or". |
| [REQ007](REQ007.md) | `multiple-shall` | singularity | error | error | Flags a single requirement that contains more than one shall/must/should. |
| [REQ008](REQ008.md) | `escape-clause` | verifiability | error | error | Flags escape clauses (if possible, as appropriate, where feasible, best effort) that make a requirement optional. |
| [REQ009](REQ009.md) | `universal-quantifier` | verifiability | warn | error | Flags universal quantifiers (all, always, never, every, any, 100%) that are impossible to verify exhaustively. |
| [REQ010](REQ010.md) | `negative-requirement` | verifiability | warn | error | Flags negative requirements ("shall not", "cannot") that describe what the system must not do. |
| [REQ011](REQ011.md) | `ambiguous-pronoun` | clarity | warn | error | Flags pronouns (it, they, this) whose referent is unclear. |
| [REQ012](REQ012.md) | `comparative-without-baseline` | verifiability | warn | error | Flags comparatives and optimisation goals (faster, better, improved, minimise) with no baseline or target. |
| [REQ013](REQ013.md) | `missing-unit` | verifiability | warn | error | Flags numeric limits ("within 2", "up to 500") that have no unit of measure. |
| [REQ014](REQ014.md) | `tbd-placeholder` | completeness | error | error | Flags placeholders (TBD, TBC, TODO, ???, "to be confirmed", [insert …]) anywhere in the document. |
| [REQ015](REQ015.md) | `open-ended-list` | completeness | warn | error | Flags open-ended lists (etc., and so on, such as, including but not limited to). |
| [REQ016](REQ016.md) | `optionality-mixing` | clarity | warn | error | Flags weak modals (should, may, could, might) in normative requirements, especially when mixed with shall/must. |
| [REQ017](REQ017.md) | `long-sentence` | clarity | warn | error | Flags sentences longer than a word limit (default 35, strict 25). |
| [REQ018](REQ018.md) | `missing-acceptance-criteria` | stories | error | error | Flags user stories that have no acceptance criteria or Given/When/Then scenarios. |
| [REQ019](REQ019.md) | `user-story-format` | stories | warn | error | Checks stories follow "As a <role>, I want <goal>, so that <benefit>". |
| [REQ020](REQ020.md) | `story-too-big` | stories | warn | error | INVEST "small" heuristics: too many acceptance criteria or scenarios, too many "and"s in the goal, or a very long story. |
| [REQ021](REQ021.md) | `ears-conformance` | structure | warn | error | Checks "shall" statements match an EARS pattern: ubiquitous, event (When), state (While), unwanted (If … then) or optional (Where). |
| [REQ022](REQ022.md) | `missing-id` | traceability | warn | error | Flags requirements without a unique ID (REQ-001, FR-12, NFR-3) in documents that use IDs. |
| [REQ023](REQ023.md) | `duplicate-id` | traceability | error | error | Flags requirement IDs that are defined more than once across all linted files. |
| [REQ024](REQ024.md) | `dangling-reference` | traceability | error | error | Flags references to requirement IDs, numbered sections or #anchors that do not exist. |
| [REQ025](REQ025.md) | `gherkin-structure` | structure | error | error | Checks Given/When/Then scenarios: steps in order, a When and a Then present, no leading And/But, Background only uses Given. |
