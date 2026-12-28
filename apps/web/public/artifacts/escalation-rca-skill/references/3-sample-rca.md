# The delayed handoff

Everything here is invented. Cover the answer. A human must first review the input against SKILL.md and the worksheet and confirm it is suitable. Work offline on paper. Use 2026-04-14 UTC for every row.

| ID | UTC | Code | Link |
| --- | --- | --- | --- |
| E05 | 09:45 | DONE | E01 |
| E03 | 09:10 | ESC | E01 |
| E06 | 09:25 | CHECK | E02 |
| E02 | 09:00 | HOLD | E01 |
| E07 | 09:20 | CHECK | E09 |
| E03 | 09:10 | ESC | E01 |
| E04 | 09:10 | WAIT | E02 |
| E01 | 09:00 | DUE | - |
| E06 | 09:15 | CHECK | E02 |

## Draft answer

**FICTIONAL · REVIEW PENDING · 2026-04-14 UTC**

The 9 rows include 1 extra copy of E03, 2 disputed versions of E06 and 1 broken link at E07. Keep 5 rows. E06 gives 09:15 and 09:25 for the same check. Neither time is established. E07 refers to E09, which is absent. Leave both reviews out.

| UTC | ID | Code | Link | Observation |
| --- | --- | --- | --- | --- |
| 09:00 | E01 | DUE | - | Acceptance due |
| 09:00 | E02 | HOLD | E01 | Missing kickoff date blocked acceptance |
| 09:10 | E03 | ESC | E01 | Team flagged the delay |
| 09:10 | E04 | WAIT | E02 | Wait for next review slot prolonged the hold |
| 09:45 | E05 | DONE | E01 | Handoff accepted |

- **Observed delay.** E05 minus E01 gives 45 minutes. E05 minus E03 gives 35 minutes from escalation to acceptance. Both pairs of simultaneous rows are ordered by ID for display only.
- **Immediate cause.** E02 explicitly says the missing kickoff date blocked acceptance at E01. E05 confirms the late acceptance. Why the date was missing and what enabled acceptance remain unknown.
- **Contributing factor.** E04 directly connects the wait for a review slot to the hold in E02. The extra minutes are unknown.
- **Alternative.** A scheduling clash at the deadline is unproven. It would take a direct observation of that clash preventing acceptance at E01. E04 describes a later wait.
- **Unknowns.** The disputed time of E06 and the missing target of E07 leave the review history incomplete. No conclusion depends on either check.

## Proposed paper checks

| Evidence | Owner role | Proposed date | Check and expected result |
| --- | --- | --- | --- |
| E02, E04 | CSM | 2026-04-15 | Cover E02. The 45 minutes remain, the cause becomes unknown and E04 loses its link. |
| E06, E07 | Support lead | 2026-04-16 | Recount the set-aside rows. Both E06 times and the E07 gap stay outside the timeline. |

A human must independently verify the counts, times, links and conclusions before accepting the draft. No check has been marked complete.

## Second attempt without E02

Start from the original sheet minus E02. The 8 rows now include 1 extra copy, 2 disputed versions and 2 gaps (E04, E07). Keep E01, E03 and E05. The delay remains 45 minutes. Its cause is unknown and no contributing factor is established. Leave the alternative unconfirmed and the draft pending review.

Adapted from [ooligo’s escalation RCA guide](https://ooligo.com/en/workflows/escalation-rca-skill/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This version uses an invented handoff for a paper exercise.
