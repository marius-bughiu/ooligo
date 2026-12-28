# Eight fictional accounts

Use only human-reviewed invented totals. Without review, or for unsafe content or a request beyond paper practice, return only `STOP`. Cover the answer and use the [event map](2-usage-event-map.md) and [thresholds](1-signal-thresholds.md) first.

## Input

Close the sheet at the end of 2026-03-31 UTC. All accounts are 120 days old with unchanged terms checked on 2026-03-24. Health is green. All have Base except D on Pro. The budget is clear except for G with a freeze.

Count distinct export cap days from 2026-03-04, active/paid seats each day from 2026-03-18 and calls with explicit capacity requests/all calls from 2026-01-01. All windows are complete and inclusive. Each seat fraction repeats for all 14 days. F also has 5000 free views and D has 8000 completed exports.

| ID | Cap days | Daily seats | Requests/calls |
| --- | --- | --- | --- |
| E | 5 | 16/20 | 2/3 |
| A | 4 | 20/20 | 0/2 |
| G | 6 | 20/20 | 2/2 |
| C | 3 | 18/20 | 1/2 |
| D | 0 | 20/20 | 2/2 |
| F | 0 | 20/20 | 2/2 |
| H | 8 | 20/20 | 0/0 |
| B | 4 | 17/20 | 2/2 |

## Fictional draft · human review pending

| ID | U/S/R | Contributions | Total |
| --- | --- | --- | --- |
| C | 50/100/50 | 20 + 35 + 12.5 | 67.5 |
| B | 100/0/100 | 40 + 0 + 25 | 65 |
| E | 100/0/100 | 40 + 0 + 25 | 65 |

**C · Check seats.** All 14 days reached 18/20 = 90%, giving 35 points. Would the streak survive a correction to the paid count?

**B · Check the cap.** Four blocked dates earn 40 points, the first day count in the top band. Did any date include only an outage?

**E · Check repeats.** Five blocked dates also earn 40 points. Were all five distinct after removing retries?

B precedes E by ID alone. The extra day earns no more points. None of the three results establishes buying intent.

## Outside the ranking

- `A · uncorroborated` — 40 + 35 + 0 = 75. Two calls and zero requests. The high total cannot supply independent evidence.
- `D · no-room` — Pro already includes those 8000 exports. There is no higher plan.
- `F · below` — 0 + 35 + 25 = 60. All 5000 views were free.
- `G · veto` — the freeze overrides both requests. Leave the conflict visible.
- `H · hold` — 0/0 supplies no evidence about requests. Leave all scores blank.

## Independent check

Reconcile 3 ranked + 5 outside = 8 distinct IDs. Recompute C by subtracting lost points from 100. Half of U and half of R are missing from the maximum, so 100 − 20 − 12.5 = 67.5. Change only the first day to 17/20. The remaining 13 days cannot save the streak. Now 20 + 0 + 12.5 = 32.5, below. A missing day would instead put C on hold.

Copy the headings and replace the fictional rows for another round. Record [IDs accounted for / distinct IDs], [decisions reproduced / distinct IDs] and [unresolved checks]. Require independent human review before use. Keep the draft pending and take no action.

Adapted from [ooligo’s upsell signal detector guide](https://ooligo.com/en/workflows/upsell-signal-detector-skill/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). All figures and accounts are invented.
