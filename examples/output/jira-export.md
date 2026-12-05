## reqlint: 19 problems in jira-export.csv

**6 errors, 13 warnings** in 5 requirements, 4 user stories, 4 acceptance criteria and 2 scenarios across 1 file. The most common problem is unmeasurable performance (2).

| Rule | Errors | Warnings |
| --- | ---: | ---: |
| [REQ004](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) unmeasurable-performance | 2 | 0 |
| [REQ005](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ005.md) passive-no-actor | 0 | 2 |
| [REQ012](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ012.md) comparative-without-baseline | 0 | 2 |
| [REQ016](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ016.md) optionality-mixing | 0 | 2 |
| [REQ019](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ019.md) user-story-format | 0 | 2 |
| [REQ003](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ003.md) subjective-terms | 0 | 1 |
| [REQ006](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ006.md) compound-requirement | 0 | 1 |
| [REQ007](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ007.md) multiple-shall | 1 | 0 |

<details><summary>6 more rules fired</summary>

| Rule | Errors | Warnings |
| --- | ---: | ---: |
| [REQ008](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ008.md) escape-clause | 1 | 0 |
| [REQ009](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ009.md) universal-quantifier | 0 | 1 |
| [REQ013](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ013.md) missing-unit | 0 | 1 |
| [REQ014](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ014.md) tbd-placeholder | 1 | 0 |
| [REQ015](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ015.md) open-ended-list | 0 | 1 |
| [REQ018](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ018.md) missing-acceptance-criteria | 1 | 0 |

</details>

### `examples/jira-export.csv`: 6 errors, 13 warnings

| Line | Severity | Finding and fix | Rule |
| ---: | --- | --- | --- |
| 7:25 | Error | Story SHOP-102 has no acceptance criteria<br>Fix: Add "Acceptance criteria:" with 2-6 testable bullets, or Given/When/Then scenarios. | [REQ018](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ018.md) missing-acceptance-criteria |
| 7:25 | Warning | User story is missing its benefit ("so that …")<br>Fix: Use "As a &lt;specific role&gt;, I want &lt;capability&gt;, so that &lt;benefit&gt;." | [REQ019](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ019.md) user-story-format |
| 8:16 | Warning | Story "Make search better" has no "As a …, I want …, so that …" statement<br>Fix: Add a statement: "As a &lt;specific role&gt;, I want &lt;capability&gt;, so that &lt;benefit&gt;." | [REQ019](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ019.md) user-story-format |
| 8:28 | Warning | Comparative "better" has no baseline<br>Fix: Add the baseline and target, e.g. "better than release 3.1 by at least 30%". | [REQ012](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ012.md) comparative-without-baseline |
| 8:42 | Warning | "should" in a spec that uses "shall": is this requirement mandatory?<br>Fix: Use "shall" if it is mandatory; otherwise move it to a "Nice to have" section. | [REQ016](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ016.md) optionality-mixing |
| 8:52 | Warning | Comparative "faster" has no baseline<br>Fix: Add the baseline and target, e.g. "faster than release 3.1 by at least 30%". | [REQ012](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ012.md) comparative-without-baseline |
| 8:96 | Error | "quickly" has no measurable bound<br>Fix: Replace "quickly": state a bound (e.g. "within 2 seconds"). | [REQ004](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) unmeasurable-performance |
| 8:120 | Error | 2 modal verbs ("must", "should") in one requirement<br>Fix: Split into separate requirements, one obligation each, and give each its own ID. | [REQ007](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ007.md) multiple-shall |
| 8:120 | Warning | Mixes mandatory and optional keywords ("should" with shall/must) in one requirement<br>Fix: Use "shall" if it is mandatory; otherwise move it to a "Nice to have" section. | [REQ016](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ016.md) optionality-mixing |
| 8:130 | Warning | Subjective term "intuitive" cannot be tested<br>Fix: Replace "intuitive": replace with a usability target (e.g. "completed in under 3 clicks by 9 of 10 test users"). | [REQ003](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ003.md) subjective-terms |
| 8:140 | Warning | Open-ended list "etc" leaves the scope undefined<br>Fix: "etc": list every item explicitly. | [REQ015](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ015.md) open-ended-list |
| 8:156 | Error | "fast" has no measurable bound<br>Fix: Replace "fast": state a bound (e.g. "within 200 ms at the 95th percentile"). | [REQ004](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) unmeasurable-performance |
| 10:70 | Warning | Compound requirement: "and notify" joins a second behaviour<br>Fix: Split into two requirements: "The system shall retry failed payments." and "The system shall notify the customer if necessary." | [REQ006](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ006.md) compound-requirement |
| 10:94 | Error | Escape clause "if necessary" makes the requirement optional<br>Fix: "if necessary": delete it and state the triggering condition. | [REQ008](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ008.md) escape-clause |
| 10:116 | Warning | Passive "shall be logged" does not name the actor<br>Fix: Name who or what does it, e.g. "The system shall log retries." | [REQ005](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ005.md) passive-no-actor |
| 14:27 | Error | Placeholder "TBD" marks an unresolved decision<br>Fix: Resolve the value now, or track it in an open-questions log with an owner and a due date. | [REQ014](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ014.md) tbd-placeholder |
| 14:85 | Warning | Passive "must be applied" does not name the actor<br>Fix: Name who or what does it, e.g. "The system must apply the discount to all items within 2." | [REQ005](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ005.md) passive-no-actor |
| 14:104 | Warning | Universal quantifier "all" cannot be verified exhaustively<br>Fix: "all": bound the set (e.g. "all invoices in the current billing period"). | [REQ009](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ009.md) universal-quantifier |
| 14:121 | Warning | Number "2" after "within" has no unit<br>Fix: Add a unit, e.g. "within 2 seconds", "2 MB", "2 attempts". | [REQ013](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ013.md) missing-unit |

<sub>**reqlint** 0.1.0, part of the PM tools family: [github.com/yashkkapilesh/reqlint](https://github.com/yashkkapilesh/reqlint). Deterministic rules run locally; no text left this machine.</sub>
