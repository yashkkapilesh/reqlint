## reqlint: 66 problems in 3 of 4 files

**28 errors, 38 warnings** in 31 requirements, 9 user stories, 5 acceptance criteria and 8 scenarios across 4 files. The most common problem is unmeasurable performance (7).

| Rule | Errors | Warnings |
| --- | ---: | ---: |
| [REQ004](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) unmeasurable-performance | 7 | 0 |
| [REQ009](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ009.md) universal-quantifier | 0 | 5 |
| [REQ025](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ025.md) gherkin-structure | 5 | 0 |
| [REQ003](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ003.md) subjective-terms | 0 | 4 |
| [REQ005](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ005.md) passive-no-actor | 0 | 4 |
| [REQ019](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ019.md) user-story-format | 0 | 4 |
| [REQ001](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ001.md) vague-adjective | 0 | 3 |
| [REQ007](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ007.md) multiple-shall | 3 | 0 |

<details><summary>16 more rules fired</summary>

| Rule | Errors | Warnings |
| --- | ---: | ---: |
| [REQ008](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ008.md) escape-clause | 3 | 0 |
| [REQ012](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ012.md) comparative-without-baseline | 0 | 3 |
| [REQ014](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ014.md) tbd-placeholder | 3 | 0 |
| [REQ016](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ016.md) optionality-mixing | 0 | 3 |
| [REQ018](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ018.md) missing-acceptance-criteria | 3 | 0 |
| [REQ024](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ024.md) dangling-reference | 3 | 0 |
| [REQ006](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ006.md) compound-requirement | 0 | 2 |
| [REQ013](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ013.md) missing-unit | 0 | 2 |
| [REQ015](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ015.md) open-ended-list | 0 | 2 |
| [REQ002](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ002.md) weasel-words | 0 | 1 |
| [REQ010](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ010.md) negative-requirement | 0 | 1 |
| [REQ011](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ011.md) ambiguous-pronoun | 0 | 1 |
| [REQ020](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ020.md) story-too-big | 0 | 1 |
| [REQ021](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ021.md) ears-conformance | 0 | 1 |
| [REQ022](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ022.md) missing-id | 0 | 1 |
| [REQ023](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ023.md) duplicate-id | 1 | 0 |

</details>

### `examples/checkout.feature`: 6 errors, 0 warnings

| Line | Severity | Finding and fix | Rule |
| ---: | --- | --- | --- |
| 4:21 | Error | "quickly" has no measurable bound<br>Fix: Replace "quickly": state a bound (e.g. "within 2 seconds"). | [REQ004](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) unmeasurable-performance |
| 8:5 | Error | Background may only contain Given steps, found "When"<br>Fix: Move actions and outcomes into each scenario. | [REQ025](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ025.md) gherkin-structure |
| 14:5 | Error | "When" after "Then": scenario tests more than one action<br>Fix: Split into one scenario per When/Then pair. | [REQ025](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ025.md) gherkin-structure |
| 15:33 | Error | "fast" has no measurable bound<br>Fix: Replace "fast": state a bound (e.g. "within 200 ms at the 95th percentile"). | [REQ004](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) unmeasurable-performance |
| 17:3 | Error | Scenario "Missing outcome" has no Then step (no verifiable outcome)<br>Fix: Add "Then &lt;observable outcome&gt;". | [REQ025](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ025.md) gherkin-structure |
| 22:5 | Error | Scenario starts with "And"<br>Fix: Start with Given (context) or When (action). | [REQ025](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ025.md) gherkin-structure |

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

### `examples/messy-brd.md`: 16 errors, 25 warnings

| Line | Severity | Finding and fix | Rule |
| ---: | --- | --- | --- |
| 3:30 | Error | Placeholder "TBD" marks an unresolved decision<br>Fix: Resolve the value now, or track it in an open-questions log with an owner and a due date. | [REQ014](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ014.md) tbd-placeholder |
| 8:20 | Error | Link to missing anchor "#glossary"<br>Fix: Update the reference to an existing ID/section, or lint the file that defines it in the same run. | [REQ024](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ024.md) dangling-reference |
| 12:32 | Error | "fast" has no measurable bound<br>Fix: Replace "fast": state a bound (e.g. "within 200 ms at the 95th percentile"). | [REQ004](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) unmeasurable-performance |
| 12:41 | Warning | Subjective term "user-friendly" cannot be tested<br>Fix: Replace "user-friendly": replace with an observable criterion (e.g. "90% of first-time users complete sign-up without help"). | [REQ003](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ003.md) subjective-terms |
| 13:54 | Warning | Compound requirement: "and charge" joins a second behaviour<br>Fix: Split into two requirements: "The system shall validate the card number." and "The system shall charge the customer." | [REQ006](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ006.md) compound-requirement |
| 14:21 | Warning | Passive "shall be generated" does not name the actor<br>Fix: Name who or what does it, e.g. "The system shall generate invoices as appropriate." | [REQ005](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ005.md) passive-no-actor |
| 14:40 | Error | Escape clause "as appropriate" makes the requirement optional<br>Fix: "as appropriate": delete it and state the exact condition. | [REQ008](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ008.md) escape-clause |
| 15:54 | Warning | Open-ended list "etc" leaves the scope undefined<br>Fix: "etc": list every item explicitly. | [REQ015](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ015.md) open-ended-list |
| 16:29 | Warning | Universal quantifier "always" cannot be verified exhaustively<br>Fix: "always": state the conditions and the verification window. | [REQ009](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ009.md) universal-quantifier |
| 16:65 | Warning | Universal quantifier "all" cannot be verified exhaustively<br>Fix: "all": bound the set (e.g. "all invoices in the current billing period"). | [REQ009](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ009.md) universal-quantifier |
| 17:23 | Warning | Mixes mandatory and optional keywords ("should" with shall/must) in one requirement<br>Fix: Use "shall" if it is mandatory; otherwise move it to a "Nice to have" section. | [REQ016](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ016.md) optionality-mixing |
| 17:71 | Error | 2 modal verbs ("should", "must") in one requirement<br>Fix: Split into separate requirements, one obligation each, and give each its own ID. | [REQ007](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ007.md) multiple-shall |
| 18:12 | Warning | Trigger "if …" comes after the response; EARS puts the condition first<br>Fix: Draft: "If the user enters a wrong password 5 times, then the system shall lock the account." | [REQ021](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ021.md) ears-conformance |
| 19:3 | Error | Duplicate requirement ID "REQ-003" (first defined at line 14)<br>Fix: Give this requirement the next unused ID. | [REQ023](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ023.md) duplicate-id |
| 19:42 | Warning | Subjective term "intuitive" cannot be tested<br>Fix: Replace "intuitive": replace with a usability target (e.g. "completed in under 3 clicks by 9 of 10 test users"). | [REQ003](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ003.md) subjective-terms |
| 19:68 | Warning | Weasel word "ideally" weakens the requirement<br>Fix: "ideally": remove it; a requirement is either required or not. | [REQ002](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ002.md) weasel-words |
| 19:91 | Error | "instantly" has no measurable bound<br>Fix: Replace "instantly": state a bound (e.g. "within 100 ms"). | [REQ004](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) unmeasurable-performance |
| 20:3 | Warning | Requirement has no ID<br>Fix: Prefix it with the next free ID, e.g. "REQ-042: …". | [REQ022](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ022.md) missing-id |
| 20:14 | Warning | Negative requirement "shall not" is hard to verify<br>Fix: State the positive behaviour, e.g. "shall reject …", "shall display an error when …", "shall lock … after …". | [REQ010](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ010.md) negative-requirement |
| 21:46 | Warning | Number "30" after "every" has no unit<br>Fix: Add a unit, e.g. "every 30 seconds", "30 MB", "30 attempts". | [REQ013](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ013.md) missing-unit |
| 21:56 | Error | 2 modal verbs ("shall", "shall") in one requirement<br>Fix: Split into separate requirements, one obligation each, and give each its own ID. | [REQ007](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ007.md) multiple-shall |
| 22:17 | Warning | Passive "shall be encrypted" does not name the actor<br>Fix: Name who or what does it, e.g. "The system shall encrypt data if possible, as described in section 7." | [REQ005](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ005.md) passive-no-actor |
| 22:36 | Error | Escape clause "if possible" makes the requirement optional<br>Fix: "if possible": delete it; state the requirement unconditionally or give the exact condition. | [REQ008](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ008.md) escape-clause |
| 22:65 | Error | Reference to missing section 7<br>Fix: Update the reference to an existing ID/section, or lint the file that defines it in the same run. | [REQ024](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ024.md) dangling-reference |
| 23:36 | Error | Reference to undefined requirement "REQ-042"<br>Fix: Update the reference to an existing ID/section, or lint the file that defines it in the same run. | [REQ024](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ024.md) dangling-reference |
| 23:53 | Warning | Vague term "robust" is not verifiable<br>Fix: Replace "robust": name the failure it must survive (e.g. "continues serving reads when one node fails"). | [REQ001](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ001.md) vague-adjective |
| 24:45 | Error | Placeholder "TBD" marks an unresolved decision<br>Fix: Resolve the value now, or track it in an open-questions log with an owner and a due date. | [REQ014](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ014.md) tbd-placeholder |
| 28:30 | Error | "highly available" has no measurable bound<br>Fix: Replace "highly available": state the availability target (e.g. "99.95% monthly"). | [REQ004](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) unmeasurable-performance |
| 28:51 | Warning | Vague term "scalable" is not verifiable<br>Fix: Replace "scalable": state load and growth targets (e.g. "supports 10,000 concurrent sessions"). | [REQ001](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ001.md) vague-adjective |
| 29:30 | Warning | Comparative "faster" has no baseline<br>Fix: Add the baseline and target, e.g. "faster than release 3.1 by at least 30%". | [REQ012](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ012.md) comparative-without-baseline |
| 30:42 | Warning | Subjective term "seamless" cannot be tested<br>Fix: Replace "seamless": state the concrete behaviour (e.g. "without re-entering credentials"). | [REQ003](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ003.md) subjective-terms |
| 30:69 | Warning | Vague term "various" is not verifiable<br>Fix: Replace "various": list the items explicitly. | [REQ001](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ001.md) vague-adjective |
| 30:152 | Warning | Universal quantifier "every" cannot be verified exhaustively<br>Fix: "every": bound the set. | [REQ009](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ009.md) universal-quantifier |
| 30:205 | Warning | Ambiguous pronoun "their": the requirement names 3 things it could refer to<br>Fix: Replace "their" with the noun it refers to. | [REQ011](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ011.md) ambiguous-pronoun |
| 30:225 | Warning | Universal quantifier "any" cannot be verified exhaustively<br>Fix: "any": bound the set or name the allowed values. | [REQ009](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ009.md) universal-quantifier |
| 36:1 | Error | User story has no acceptance criteria<br>Fix: Add "Acceptance criteria:" with 2-6 testable bullets, or Given/When/Then scenarios. | [REQ018](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ018.md) missing-acceptance-criteria |
| 36:1 | Warning | User story is missing its benefit ("so that …")<br>Fix: Use "As a &lt;specific role&gt;, I want &lt;capability&gt;, so that &lt;benefit&gt;." | [REQ019](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ019.md) user-story-format |
| 40:1 | Warning | Story looks too big: 2 "and/or" in the goal (max 1)<br>Fix: Split by workflow step, business rule, data variation or happy/unhappy path, one goal per story. | [REQ020](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ020.md) story-too-big |
| 47:3 | Error | "When" after "Then": scenario tests more than one action<br>Fix: Split into one scenario per When/Then pair. | [REQ025](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ025.md) gherkin-structure |
| 50:5 | Error | User story has no acceptance criteria<br>Fix: Add "Acceptance criteria:" with 2-6 testable bullets, or Given/When/Then scenarios. | [REQ018](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ018.md) missing-acceptance-criteria |
| 50:5 | Warning | Story "Story: Notifications" has no "As a …, I want …, so that …" statement<br>Fix: Add a statement: "As a &lt;specific role&gt;, I want &lt;capability&gt;, so that &lt;benefit&gt;." | [REQ019](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ019.md) user-story-format |

<sub>**reqlint** 0.1.0, part of the PM tools family: [github.com/yashkkapilesh/reqlint](https://github.com/yashkkapilesh/reqlint). Deterministic rules run locally; no text left this machine.</sub>
