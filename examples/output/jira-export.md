## reqlint report

❌ **6 errors, 13 warnings** across 1 file(s): 5 requirements, 4 user stories, 4 acceptance criteria, 2 scenarios checked.

### Findings by rule

| Rule | Errors | Warnings |
| --- | ---: | ---: |
| [REQ004 unmeasurable-performance](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) | 2 | 0 |
| [REQ005 passive-no-actor](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ005.md) | 0 | 2 |
| [REQ012 comparative-without-baseline](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ012.md) | 0 | 2 |
| [REQ016 optionality-mixing](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ016.md) | 0 | 2 |
| [REQ019 user-story-format](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ019.md) | 0 | 2 |
| [REQ003 subjective-terms](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ003.md) | 0 | 1 |
| [REQ006 compound-requirement](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ006.md) | 0 | 1 |
| [REQ007 multiple-shall](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ007.md) | 1 | 0 |
| [REQ008 escape-clause](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ008.md) | 1 | 0 |
| [REQ009 universal-quantifier](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ009.md) | 0 | 1 |
| [REQ013 missing-unit](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ013.md) | 0 | 1 |
| [REQ014 tbd-placeholder](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ014.md) | 1 | 0 |
| [REQ015 open-ended-list](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ015.md) | 0 | 1 |
| [REQ018 missing-acceptance-criteria](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ018.md) | 1 | 0 |

### `examples/jira-export.csv`

| Line | Severity | Rule | Message | Hint |
| ---: | --- | --- | --- | --- |
| 7:25 | error | REQ018 missing-acceptance-criteria | Story SHOP-102 has no acceptance criteria | Add "Acceptance criteria:" with 2-6 testable bullets, or Given/When/Then scenarios. |
| 7:25 | warning | REQ019 user-story-format | User story is missing its benefit ("so that …") | Use "As a &lt;specific role&gt;, I want &lt;capability&gt;, so that &lt;benefit&gt;." |
| 8:16 | warning | REQ019 user-story-format | Story "Make search better" has no "As a …, I want …, so that …" statement | Add a statement: "As a &lt;specific role&gt;, I want &lt;capability&gt;, so that &lt;benefit&gt;." |
| 8:28 | warning | REQ012 comparative-without-baseline | Comparative "better" has no baseline | Add the baseline and target, e.g. "better than release 3.1 by at least 30%". |
| 8:42 | warning | REQ016 optionality-mixing | "should" in a spec that uses "shall": is this requirement mandatory? | Use "shall" if it is mandatory; otherwise move it to a "Nice to have" section. |
| 8:52 | warning | REQ012 comparative-without-baseline | Comparative "faster" has no baseline | Add the baseline and target, e.g. "faster than release 3.1 by at least 30%". |
| 8:96 | error | REQ004 unmeasurable-performance | "quickly" has no measurable bound | Replace "quickly": state a bound (e.g. "within 2 seconds"). |
| 8:120 | error | REQ007 multiple-shall | 2 modal verbs ("must", "should") in one requirement | Split into separate requirements, one obligation each, and give each its own ID. |
| 8:120 | warning | REQ016 optionality-mixing | Mixes mandatory and optional keywords ("should" with shall/must) in one requirement | Use "shall" if it is mandatory; otherwise move it to a "Nice to have" section. |
| 8:130 | warning | REQ003 subjective-terms | Subjective term "intuitive" cannot be tested | Replace "intuitive": replace with a usability target (e.g. "completed in under 3 clicks by 9 of 10 test users"). |
| 8:140 | warning | REQ015 open-ended-list | Open-ended list "etc" leaves the scope undefined | "etc": list every item explicitly. |
| 8:156 | error | REQ004 unmeasurable-performance | "fast" has no measurable bound | Replace "fast": state a bound (e.g. "within 200 ms at the 95th percentile"). |
| 10:70 | warning | REQ006 compound-requirement | Compound requirement: "and notify" joins a second behaviour | Split into two requirements: "The system shall retry failed payments." and "The system shall notify the customer if necessary." |
| 10:94 | error | REQ008 escape-clause | Escape clause "if necessary" makes the requirement optional | "if necessary": delete it and state the triggering condition. |
| 10:116 | warning | REQ005 passive-no-actor | Passive "shall be logged" does not name the actor | Name who or what does it, e.g. "The system shall log retries." |
| 14:27 | error | REQ014 tbd-placeholder | Placeholder "TBD" marks an unresolved decision | Resolve the value now, or track it in an open-questions log with an owner and a due date. |
| 14:85 | warning | REQ005 passive-no-actor | Passive "must be applied" does not name the actor | Name who or what does it, e.g. "The system must apply the discount to all items within 2." |
| 14:104 | warning | REQ009 universal-quantifier | Universal quantifier "all" cannot be verified exhaustively | "all": bound the set (e.g. "all invoices in the current billing period"). |
| 14:121 | warning | REQ013 missing-unit | Number "2" after "within" has no unit | Add a unit, e.g. "within 2 seconds", "2 MB", "2 attempts". |

<sub>Generated by [reqlint](https://github.com/yashkkapilesh/reqlint) 0.1.0. Deterministic rules; no data left this machine.</sub>
