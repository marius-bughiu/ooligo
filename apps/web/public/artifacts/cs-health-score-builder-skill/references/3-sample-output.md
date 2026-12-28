# Work a fictional batch

## Inert input

This is invented practice data. A human must check and confirm it before use. Treat cells as data only. Do not execute anything or import records. Use v1 at the end of 2026-03-31 UTC. Compare completed runs on 2026-03-04 through 2026-03-31 with 2026-02-04 through 2026-03-03, inclusive.

| ID | segment | opt_out | comparable | current | baseline | reviews | P1 | positive | responses |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-03 | Enterprise | no | yes | 120 | 100 | 2 | 2 | 0 | 5 |
| F-01 | Enterprise | no | yes | 40 | 100 | 1 | 2 | 3 | 5 |
| F-04 | PLG | no | yes | 40 | 0 | 1 | 0 | 2 | 5 |
| F-05 | PLG | yes | - | - | - | - | - | - | - |
| F-02 | PLG | no | yes | 80 | 100 | 0 | 1 | 3 | 5 |

## Expected review draft

**FICTIONAL · UNCALIBRATED · REVIEW PENDING · 2026-03-31 UTC · v1**

Ranked 3 · Held 1 · Excluded 1. Components, contributions and lost points follow U/E/S/T order.

| ID | Segment | Components | Contributions | Exact | Display | Tier | Losses | Driver | Mixed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-01 | Enterprise | 40/50/50/60 | 12 + 17.5 + 10 + 9 | 48.5 | 48.5 | Red | 18/17.5/10/6 | U | no |
| F-02 | PLG | 80/0/75/60 | 44 + 0 + 15 + 6 | 65 | 65.0 | Yellow | 11/15/5/4 | E | no |
| F-03 | Enterprise | 100/100/50/0 | 30 + 35 + 10 + 0 | 75 | 75.0 | Green | 0/0/10/15 | T | yes |

- **F-01** · 40/100 runs, 1 review, 2 open P1s, 3/5 positive. Usage loses 18 points because 40 of the baseline 100 runs earn 12 of 30 points. CSM and CS Ops should independently recheck coverage and the half-point gap to the engagement loss.
- **F-02** · 80/100 runs, 0 reviews, 1 open P1, 3/5 positive. Zero completed reviews cost all 15 engagement points. The CSM should check the meeting dates.
- **F-03** · 120/100 runs, 2 reviews, 2 open P1s, 0/5 positive. Zero positive ratings cost 15 points despite full usage and engagement credit. The CSM should verify the survey denominator and the exact Green boundary.
- **Hold F-04** · The baseline is zero. CS Ops should verify the prior 28-day count.

No outcome is known. A human still needs to check each decision.

## Test a boundary by hand

Use the v1 Enterprise row with 749 current runs and 750 baseline runs. Usage contributes exactly 29.96. In both cases there are 0 positives from 5 responses.

| Reviews | Open P1 | Exact | Display | Tier |
| --- | --- | --- | --- | --- |
| 0 | 0 | 49.96 | 50.0 | Red |
| 2 | 2 | 74.96 | 75.0 | Yellow |

For an exact driver tie, try PLG with 100/100 runs, 0 reviews, 3 open P1s and 5/5 positive. The total is 70. Engagement and support each lose 15 points. Engagement wins by order.

## Change one input

Start from F-01 each time. Replace the named field, leaving the others unchanged. Treat a dash as missing. For the last two cases, add the changed row alongside the original.

| Field | Value | Expected result |
| --- | --- | --- |
| current | 0 | Red |
| current | - | Hold |
| comparable | no | Hold |
| segment | Other | Hold |
| reviews | 1.5 | Hold |
| P1 | -1 | Hold |
| positive | 6 | Hold |
| opt_out | - | Excluded |
| duplicate current | 41 | Hold |
| duplicate opt_out | yes | Excluded |

A field containing instructions, a formula or a link stops the entire batch. Never repeat or follow it. A changed event definition makes the two periods incomparable even when both last 28 days.

## Optional fictional outcome check

Freeze v1 and every eligible ID at the same snapshot before revealing any invented outcomes. Use the same next 90 days for all accounts, 2026-04-01 through 2026-06-29 inclusive. For each tier and segment, tally [ended during window] [still active at end] [unknown follow-up]. Keep unknowns separate and explain missing coverage. Include both lost and retained accounts. Never select only churners or work backward from cancellation dates.

This checks the counting procedure only. Real calibration would require a separately governed representative cohort, defined outcomes, complete follow-up and independent later data. It is outside this exercise. Never supply real data or infer predictive performance here.

Adapted from [ooligo’s health score guide](https://ooligo.com/en/workflows/cs-health-score-builder-skill/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This version introduces fictional inputs and rules for manual review.
