# Handoff worksheet

Use one paper sheet per attempt. Before copying anything, apply the stop check in SKILL.md. A human must review all rows and confirm they are invented. The exercise date is 2026-04-14 UTC throughout.

## Input card

Use only these four fields in order. The codes stand for the exact statements below. Never translate a real situation into these codes.

| Field | Allowed value |
| --- | --- |
| ID | E followed by two digits, E01 through E99 |
| UTC | HH:MM from 00:00 through 23:59 on the exercise date |
| Code | DUE, HOLD, ESC, WAIT, DONE or CHECK |
| Link | One ID in the same format, or a single dash for no link |

Reject the whole sheet with only `STOP` for any other input. A valid ID pointing to an absent row is a gap to document. Do not look it up.

| Code | Observation | Required target |
| --- | --- | --- |
| DUE | Acceptance was due at this minute. | - |
| HOLD | A missing kickoff date blocked acceptance at the deadline. | DUE at the same minute |
| ESC | The team flagged the overdue handoff. | DUE earlier |
| WAIT | Waiting for the next review slot prolonged the hold. | HOLD earlier |
| DONE | The team accepted the handoff. | DUE earlier |
| CHECK | A review of the linked hold took place. | HOLD earlier |

## Reconcile the sheet

- Cross out extra exact copies, retaining the count. If any field differs under one ID, set aside every version, even if several agree. Record the competing values. Never select by frequency or average the times.
- Each code except CHECK describes one milestone. If different IDs claim the same milestone anywhere on the original sheet, set all contenders aside as disputed. Keep distinct checks with different IDs even if their times match.
- Set aside rows with absent, disputed, wrong or mistimed targets. Check DUE first, then its dependents, then rows that rely on HOLD. A link to a row set aside cannot support a claim. Record each gap without inventing a replacement.
- Sort the rest by UTC and then ID. If ESC, WAIT or CHECK falls at or after a usable DONE, flag it as inconsistent with an open delay and set it aside. Keep the completion time. Record no causal ordering within a minute.

## Fill in by hand

**FICTIONAL · REVIEW PENDING · 2026-04-14 UTC**

- Input count ___ = extra copies ___ + disputed versions ___ + rows with gaps or inconsistent times ___ + usable rows ___.
- Disputes and gaps by ID, conflicting values, absent links and affected claims ___.
- Timeline, one line per usable row, with UTC, ID, observation and supporting link ___.
- Deadline ___ and acceptance ___ by ID. Minutes late ___ or unknown because ___.
- Immediate cause and direct evidence IDs ___ or unknown. Underlying reason still unknown ___.
- Contributing factor and evidence IDs ___ or none established. Additional minutes ___ or unknown.
- Alternative explanation ___, supporting evidence if any ___, missing evidence needed ___.
- Proposed paper check ___ tied to ID or gap ___, owner role ___, proposed date ___, observable result ___.
- Human review pending. Independently recount the original rows, recalculate the interval, challenge each explanation and check the role, date and result. Leave disputed findings open.

Adapted from [ooligo’s escalation RCA guide](https://ooligo.com/en/workflows/escalation-rca-skill/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This version uses an invented handoff for a paper exercise.
