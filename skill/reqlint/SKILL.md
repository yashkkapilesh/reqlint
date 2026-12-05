---
name: reqlint
description: Lint requirements, user stories, BRDs, PRDs, SRS documents, Gherkin feature files and Jira/Linear CSV exports with reqlint, "ESLint for requirements". Use when the user asks to review requirement quality, check whether stories are ready for development, find vague or untestable requirements, check acceptance criteria, convert requirements to EARS, or clean up a spec before sign-off. Triggers include "lint my requirements", "review these user stories", "are these stories ready", "check this BRD", "EARS rewrite", "acceptance criteria missing", "INVEST check".
---

# reqlint: ESLint for requirements

reqlint is a deterministic linter: the same document always gets the same findings. Run it first,
then add judgement on top. Never invent findings the tool did not report, and label your own
observations separately.

## 1. Run the linter (deterministic)

Prefer the CLI if Node.js 20+ is available:

```bash
npx reqlint <files-or-globs> --format json --fix-suggestions > /tmp/reqlint.json   # machine-readable
npx reqlint <files-or-globs> --fix-suggestions                                      # human-readable
```

- Supported inputs: `.md`, `.txt`, `.feature`, `.csv` (Jira/Linear exports with Summary, Description and Acceptance Criteria columns).
- If the user pasted text, save it to a temporary `.md` file first (or pipe it: `npx reqlint --stdin --stdin-filename spec.md`).
- Respect an existing `.reqlintrc.json`. Use `--preset strict` only if the user asks for a strict review.
- Exit code 1 means errors were found. That is expected, not a tool failure.
- Do not pass `--llm` unless the user explicitly asks for it. It sends text to a third-party API.

## 2. Report

1. **Summary line**: "reqlint: X errors, Y warnings across N requirements / M stories".
2. **Top issues by rule**: group findings by rule ID (e.g. `REQ004 unmeasurable-performance`), most frequent first.
3. **Table**: `Line | Rule | Excerpt | Severity | Suggested rewrite`. Base each rewrite on the tool's `hint`
   and `fix`, and keep placeholders like `<N ms>` for any numbers the user has not given you.
4. **Judgement layer** (clearly labelled "Reviewer notes, not from reqlint"): conflicts between requirements,
   missing error/negative paths, undefined glossary terms, implementation leakage, and missing NFRs
   (security, accessibility, performance).
5. **Readiness**: "Ready for dev: K of M stories". A story is ready when it has no `error`-level findings.

Rewrite failing requirements in EARS form:

- Ubiquitous: `The <system> shall <response>.`
- Event: `When <trigger>, the <system> shall <response>.`
- State: `While <state>, the <system> shall <response>.`
- Unwanted: `If <condition>, then the <system> shall <response>.`
- Optional: `Where <feature>, the <system> shall <response>.`

## 3. Fallback when the CLI is not available

If you cannot run Node.js, apply the same rules by hand and say that results are approximate:
vague adjectives (robust, adequate, scalable), weasel words (usually, ideally), subjective terms
(user-friendly, intuitive), performance words without numbers (fast, real-time), passive voice
without an actor, "and"/"or" joining two behaviours, more than one shall, escape clauses (if possible,
as appropriate), universal quantifiers (all, always, never), negative requirements (shall not),
leading or ambiguous pronouns, comparatives without a baseline, numbers without units, TBD/TBC/TODO,
open-ended lists (etc., such as), should/may mixed with shall, sentences over 35 words, stories without
acceptance criteria, stories not in "As a / I want / so that" form, oversized stories (more than 8 ACs,
or several "and"s in the goal), non-EARS shall statements, missing/duplicate IDs, references to missing
IDs or sections, and Given/When/Then out of order.

Full rule docs: https://github.com/yashkkapilesh/reqlint/tree/main/docs/rules
