## reqlint report

❌ **28 errors, 38 warnings** across 4 file(s): 31 requirements, 9 user stories, 5 acceptance criteria, 8 scenarios checked.

### Findings by rule

| Rule | Errors | Warnings |
| --- | ---: | ---: |
| [REQ004 unmeasurable-performance](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ004.md) | 7 | 0 |
| [REQ009 universal-quantifier](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ009.md) | 0 | 5 |
| [REQ025 gherkin-structure](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ025.md) | 5 | 0 |
| [REQ003 subjective-terms](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ003.md) | 0 | 4 |
| [REQ005 passive-no-actor](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ005.md) | 0 | 4 |
| [REQ019 user-story-format](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ019.md) | 0 | 4 |
| [REQ001 vague-adjective](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ001.md) | 0 | 3 |
| [REQ007 multiple-shall](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ007.md) | 3 | 0 |
| [REQ008 escape-clause](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ008.md) | 3 | 0 |
| [REQ012 comparative-without-baseline](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ012.md) | 0 | 3 |
| [REQ014 tbd-placeholder](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ014.md) | 3 | 0 |
| [REQ016 optionality-mixing](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ016.md) | 0 | 3 |
| [REQ018 missing-acceptance-criteria](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ018.md) | 3 | 0 |
| [REQ024 dangling-reference](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ024.md) | 3 | 0 |
| [REQ006 compound-requirement](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ006.md) | 0 | 2 |
| [REQ013 missing-unit](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ013.md) | 0 | 2 |
| [REQ015 open-ended-list](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ015.md) | 0 | 2 |
| [REQ002 weasel-words](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ002.md) | 0 | 1 |
| [REQ010 negative-requirement](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ010.md) | 0 | 1 |
| [REQ011 ambiguous-pronoun](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ011.md) | 0 | 1 |
| [REQ020 story-too-big](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ020.md) | 0 | 1 |
| [REQ021 ears-conformance](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ021.md) | 0 | 1 |
| [REQ022 missing-id](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ022.md) | 0 | 1 |
| [REQ023 duplicate-id](https://github.com/yashkkapilesh/reqlint/blob/main/docs/rules/REQ023.md) | 1 | 0 |

### `examples/checkout.feature`

| Line | Severity | Rule | Message | Hint |
| ---: | --- | --- | --- | --- |
| 4:21 | error | REQ004 unmeasurable-performance | "quickly" has no measurable bound | Replace "quickly": state a bound (e.g. "within 2 seconds"). |
| 8:5 | error | REQ025 gherkin-structure | Background may only contain Given steps, found "When" | Move actions and outcomes into each scenario. |
| 14:5 | error | REQ025 gherkin-structure | "When" after "Then": scenario tests more than one action | Split into one scenario per When/Then pair. |
| 15:33 | error | REQ004 unmeasurable-performance | "fast" has no measurable bound | Replace "fast": state a bound (e.g. "within 200 ms at the 95th percentile"). |
| 17:3 | error | REQ025 gherkin-structure | Scenario "Missing outcome" has no Then step (no verifiable outcome) | Add "Then &lt;observable outcome&gt;". |
| 22:5 | error | REQ025 gherkin-structure | Scenario starts with "And" | Start with Given (context) or When (action). |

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

### `examples/messy-brd.md`

| Line | Severity | Rule | Message | Hint |
| ---: | --- | --- | --- | --- |
| 3:30 | error | REQ014 tbd-placeholder | Placeholder "TBD" marks an unresolved decision | Resolve the value now, or track it in an open-questions log with an owner and a due date. |
| 8:20 | error | REQ024 dangling-reference | Link to missing anchor "#glossary" | Update the reference to an existing ID/section, or lint the file that defines it in the same run. |
| 12:32 | error | REQ004 unmeasurable-performance | "fast" has no measurable bound | Replace "fast": state a bound (e.g. "within 200 ms at the 95th percentile"). |
| 12:41 | warning | REQ003 subjective-terms | Subjective term "user-friendly" cannot be tested | Replace "user-friendly": replace with an observable criterion (e.g. "90% of first-time users complete sign-up without help"). |
| 13:54 | warning | REQ006 compound-requirement | Compound requirement: "and charge" joins a second behaviour | Split into two requirements: "The system shall validate the card number." and "The system shall charge the customer." |
| 14:21 | warning | REQ005 passive-no-actor | Passive "shall be generated" does not name the actor | Name who or what does it, e.g. "The system shall generate invoices as appropriate." |
| 14:40 | error | REQ008 escape-clause | Escape clause "as appropriate" makes the requirement optional | "as appropriate": delete it and state the exact condition. |
| 15:54 | warning | REQ015 open-ended-list | Open-ended list "etc" leaves the scope undefined | "etc": list every item explicitly. |
| 16:29 | warning | REQ009 universal-quantifier | Universal quantifier "always" cannot be verified exhaustively | "always": state the conditions and the verification window. |
| 16:65 | warning | REQ009 universal-quantifier | Universal quantifier "all" cannot be verified exhaustively | "all": bound the set (e.g. "all invoices in the current billing period"). |
| 17:23 | warning | REQ016 optionality-mixing | Mixes mandatory and optional keywords ("should" with shall/must) in one requirement | Use "shall" if it is mandatory; otherwise move it to a "Nice to have" section. |
| 17:71 | error | REQ007 multiple-shall | 2 modal verbs ("should", "must") in one requirement | Split into separate requirements, one obligation each, and give each its own ID. |
| 18:12 | warning | REQ021 ears-conformance | Trigger "if …" comes after the response; EARS puts the condition first | Draft: "If the user enters a wrong password 5 times, then the system shall lock the account." |
| 19:3 | error | REQ023 duplicate-id | Duplicate requirement ID "REQ-003" (first defined at line 14) | Give this requirement the next unused ID. |
| 19:42 | warning | REQ003 subjective-terms | Subjective term "intuitive" cannot be tested | Replace "intuitive": replace with a usability target (e.g. "completed in under 3 clicks by 9 of 10 test users"). |
| 19:68 | warning | REQ002 weasel-words | Weasel word "ideally" weakens the requirement | "ideally": remove it; a requirement is either required or not. |
| 19:91 | error | REQ004 unmeasurable-performance | "instantly" has no measurable bound | Replace "instantly": state a bound (e.g. "within 100 ms"). |
| 20:3 | warning | REQ022 missing-id | Requirement has no ID | Prefix it with the next free ID, e.g. "REQ-042: …". |
| 20:14 | warning | REQ010 negative-requirement | Negative requirement "shall not" is hard to verify | State the positive behaviour, e.g. "shall reject …", "shall display an error when …", "shall lock … after …". |
| 21:46 | warning | REQ013 missing-unit | Number "30" after "every" has no unit | Add a unit, e.g. "every 30 seconds", "30 MB", "30 attempts". |
| 21:56 | error | REQ007 multiple-shall | 2 modal verbs ("shall", "shall") in one requirement | Split into separate requirements, one obligation each, and give each its own ID. |
| 22:17 | warning | REQ005 passive-no-actor | Passive "shall be encrypted" does not name the actor | Name who or what does it, e.g. "The system shall encrypt data if possible, as described in section 7." |
| 22:36 | error | REQ008 escape-clause | Escape clause "if possible" makes the requirement optional | "if possible": delete it; state the requirement unconditionally or give the exact condition. |
| 22:65 | error | REQ024 dangling-reference | Reference to missing section 7 | Update the reference to an existing ID/section, or lint the file that defines it in the same run. |
| 23:36 | error | REQ024 dangling-reference | Reference to undefined requirement "REQ-042" | Update the reference to an existing ID/section, or lint the file that defines it in the same run. |
| 23:53 | warning | REQ001 vague-adjective | Vague term "robust" is not verifiable | Replace "robust": name the failure it must survive (e.g. "continues serving reads when one node fails"). |
| 24:45 | error | REQ014 tbd-placeholder | Placeholder "TBD" marks an unresolved decision | Resolve the value now, or track it in an open-questions log with an owner and a due date. |
| 28:30 | error | REQ004 unmeasurable-performance | "highly available" has no measurable bound | Replace "highly available": state the availability target (e.g. "99.95% monthly"). |
| 28:51 | warning | REQ001 vague-adjective | Vague term "scalable" is not verifiable | Replace "scalable": state load and growth targets (e.g. "supports 10,000 concurrent sessions"). |
| 29:30 | warning | REQ012 comparative-without-baseline | Comparative "faster" has no baseline | Add the baseline and target, e.g. "faster than release 3.1 by at least 30%". |
| 30:42 | warning | REQ003 subjective-terms | Subjective term "seamless" cannot be tested | Replace "seamless": state the concrete behaviour (e.g. "without re-entering credentials"). |
| 30:69 | warning | REQ001 vague-adjective | Vague term "various" is not verifiable | Replace "various": list the items explicitly. |
| 30:152 | warning | REQ009 universal-quantifier | Universal quantifier "every" cannot be verified exhaustively | "every": bound the set. |
| 30:205 | warning | REQ011 ambiguous-pronoun | Ambiguous pronoun "their": the requirement names 3 things it could refer to | Replace "their" with the noun it refers to. |
| 30:225 | warning | REQ009 universal-quantifier | Universal quantifier "any" cannot be verified exhaustively | "any": bound the set or name the allowed values. |
| 36:1 | error | REQ018 missing-acceptance-criteria | User story has no acceptance criteria | Add "Acceptance criteria:" with 2-6 testable bullets, or Given/When/Then scenarios. |
| 36:1 | warning | REQ019 user-story-format | User story is missing its benefit ("so that …") | Use "As a &lt;specific role&gt;, I want &lt;capability&gt;, so that &lt;benefit&gt;." |
| 40:1 | warning | REQ020 story-too-big | Story looks too big: 2 "and/or" in the goal (max 1) | Split by workflow step, business rule, data variation or happy/unhappy path, one goal per story. |
| 47:3 | error | REQ025 gherkin-structure | "When" after "Then": scenario tests more than one action | Split into one scenario per When/Then pair. |
| 50:5 | error | REQ018 missing-acceptance-criteria | User story has no acceptance criteria | Add "Acceptance criteria:" with 2-6 testable bullets, or Given/When/Then scenarios. |
| 50:5 | warning | REQ019 user-story-format | Story "Story: Notifications" has no "As a …, I want …, so that …" statement | Add a statement: "As a &lt;specific role&gt;, I want &lt;capability&gt;, so that &lt;benefit&gt;." |

<sub>Generated by [reqlint](https://github.com/yashkkapilesh/reqlint) 0.1.0. Deterministic rules; no data left this machine.</sub>
