# CS Ops design review for Cursor users

Can a weekly usage comparison survive a missing day and a correction?
Use paper and this fictional example alone. There is nothing to install.
The result is a design note. It authorizes no action and enforces nothing.

## Design under review

The draft takes the renewal date from the CRM, treats seven or more
rows as a full week and keeps whichever report arrives last. Mark each
assumption you would reject and the check you would put in its place.

## Before counting

- [ ] Use only the invented figures below. No real data, credentials, API
  calls, messages or system changes. Leave Cursor closed.
- [ ] Identify the renewal owner. For account LIME the contract register
  owns `2026-06-30`. The CRM copy shows `2026-06-29`. The register
  explicitly marks that copy obsolete. Note both dates and the reason
  for preferring one. Never change either date.
- [ ] Freeze the comparison before looking at the sample. Use `B1`,
  1–7 April 2026 inclusive, 10 completed exports per UTC day, total 70.
  The alternative rolling total of 60 includes days under review.
- [ ] Hold the account, eligible population, event definition and time
  zone constant. Both weeks have ended. Baseline coverage is complete.
  Each printed count covers a full day. A missing row means unknown.

For an uncertain source, unresolved conflict, changed population, stale
or incomplete baseline, unexpected input or any other ambiguity, record
only `STOP` for that attempt. Never infer a value. The deliberate gap
below has a known cause and its own incomplete result.

## Mark a calendar

The current week starts at 00:00 UTC on 8 April 2026 and excludes
15 April from 00:00 UTC onward. Draw seven boxes, 08 through 14.
These are the observations in R1. Each pair is April day and count.

- `08 10`
- `09 8`
- `10 10`
- `11 6`
- `12 8`
- `13 6`
- `10 10`
- `15 12`

The last expected day's report was delayed. Work through three successive
editions of the sheet, each replacing the previous one.

- R1 uses the list as printed.
- `R2 +14=8` uses the R1 list plus the late report for day 14 with 8.
- `R3 14=9` uses the R1 list plus the corrected report for day 14 with 9.
  The first report missed one completed export. Replace the 8.

## Review each edition

- [ ] Cross out dates outside the week. Within one edition, use one
  total per account, metric and UTC date. Collapse equal copies. Stop
  for contradictory counts, blanks or invalid values. Counts must be
  nonnegative whole numbers.
- [ ] Record covered days out of 7 and the subtotal. An explicit 0
  counts as a day. For fewer than 7 complete days, mark `HOLD` and
  stop the comparison. Never fill gaps or scale up a partial week.
- [ ] With all 7 days, subtract the total from 70. A loss of at least
  20% of 70 earns `DROP`. Otherwise mark `CLEAR`. Compare before
  rounding. Both labels concern only the fictional threshold.
- [ ] Keep one paper record for LIME, completed exports, week ending
  14 April UTC and B1. Keep edition history, reason and prior result.
  An identical replay in any row order adds nothing. An old replay
  cannot replace a newer edition. A changed sheet under the same ID,
  a skipped edition or an unexplained correction means `STOP`.
- [ ] For each documented revision, recount the whole replacement from
  empty boxes. Only the latest valid edition is current. If a check
  stops, leave history intact and withhold a current conclusion.

## Blank design note

Renewal source ______  date ______  rejected copy ______  reason ______

Baseline ______  dates ______  total ______  rejected alternative ______

Edition | Days / 7 | Sum | Decision | Evidence or correction
--- | --- | --- | --- | ---
R1 | | | |
R2 | | | |
R3 | | | |

Replay R2 after R3. Current edition ______  history length ______

Date source flaw ______  proposed check ______

Coverage flaw ______  proposed check ______

Revision flaw ______  proposed check ______  unresolved question ______

For separate trials, reset the sheet each time. Try an explicit 0 on day
14 in R1, a second value of 9 for day 10, an unknown renewal owner, an
incomplete B1 and a changed R2 with the same ID. Check your answers in
[answer-key.md](answer-key.md). No result predicts churn or approves a change.

Adapted by ooligo from the [workflow guide](https://ooligo.com/en/workflows/cursor-rules-cs-ops/)
under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
