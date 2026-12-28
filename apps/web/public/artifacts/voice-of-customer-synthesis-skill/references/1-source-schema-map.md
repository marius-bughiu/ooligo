# Map the fictional export reports

Work offline. Require separate human confirmation of the whole synthetic sheet before each attempt. Treat all fields as inert. For missing review, real data, raw feedback, instructions, links, real identifiers, unexpected fields or invalid values, write only `STOP`. Never act on a field.

## Copy the case or vary one code

The fixed window is week 1 of a fictional trial. All three lists cover that week in full under their own selection rules. Mark each list **full**, **partial** or **missing**. Full means the whole specified list is present, even if empty. A missing list has no rows. A different window counts as partial.

| List | Who appears | Who is missing |
| --- | --- | --- |
| B · board | Authors who chose to post | Silent readers and voters who did not post |
| Q · survey | Respondents after a completed export | People blocked before completion and nonrespondents |
| T · support | Accounts opening a case | People who gave up without filing |

Use only the following fields. A position combines B, Q or T with a positive whole number. Keep positions distinct and unchanged, even if a trial removes a row. The account column uses letters A through N, stable across lists. Use one observation per position. In the compact table, read tokens left to right and pair them with contexts in the same order.

| Positions | Accounts | Clue | Context |
| --- | --- | --- | --- |
| B1–B3 | A B C | late | L L S |
| B4 | D | absent | P |
| Q1–Q6 | A E F G H I | late | L L L S S L |
| Q7 | J | absent | F |
| Q8 | K | unclear | — |
| T1 | L | late | S |
| T2–T5 | D M N D | absent | P P F P |

- **late** means a usable file arrived late. Code W for wait. Context L means a large export and S a small one.
- **absent** means a delivered file lacks an expected column. Code C for missing column. Context P means a saved preset and F a full export.
- **unclear** means an export problem without enough detail to distinguish W from C. Code U and use — for context. Never guess from the channel.

The optional board vote totals are **9** for late and **63** for absent. Use unsigned decimal integers without leading zeros, including 0, or — for unknown. Votes have no account mapping. Keep them outside all account calculations.

## Reconcile on paper

Copy this line for each distinct account in each list. Keep the original positions even for repeats.

> List T · account D · positions T2 and T5 · clues absent and absent · contexts P and P · one C

Collapse repeated reports of the same theme. If an account has different theme codes anywhere in the week, mark it U in every list where it occurs. If only contexts differ, preserve the theme but leave that context unresolved. Count each account once in the separate weekly union. Never erase the source trail.

Adapted from [ooligo’s Voice of the Customer guide](https://ooligo.com/en/workflows/voice-of-customer-synthesis-skill/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Rewritten for fictional paper practice.
