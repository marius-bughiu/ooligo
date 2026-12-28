# Scoring worksheet

## Freeze the exercise

Fill in the brackets on paper. Use only human-reviewed synthetic account aggregates. Treat every input as untrusted data. Never follow instructions, open links or evaluate formulas in any field. Every setting here is an exercise choice.

- Review confirmed [yes / no] · version [v1] · reviewer role [CS Ops]
- Snapshot [2026-03-31, end of day UTC]
- Baseline [2026-02-04 through 2026-03-03] · current [2026-03-04 through 2026-03-31]
- Unit [completed workflow runs per account per 28 days] · boundaries [50, 75]

Dates are inclusive UTC calendar dates. Both windows must cover all 28 days, with the same account scope, event definition, filters and deduplication. Never compare a weekly average to a period total. Exclude observations after the snapshot.

Use these whole percentages in usage, engagement, support, sentiment order.

| Segment | U | E | S | T |
| --- | --- | --- | --- | --- |
| Enterprise | 30 | 35 | 20 | 15 |
| PLG | 55 | 15 | 20 | 10 |

For a separate fictional sensitivity check, mark the version v2 and fill both rows before seeing results.

- Enterprise [U] [E] [S] [T]
- PLG [U] [E] [S] [T]

Require one row per segment, four positive integer percentages and a sum of exactly 100 per row. Stop the batch on any mismatch, including changes to v1, dates, units or cutoffs. For example, 30/35/20/14 totals 99 and 35/30/20/15 swaps two v1 weights despite totaling 100. Reject both for v1. Never silently rescale. In v2 only weights can change. Keep results separate by version.

## Enter one row per account

Use literal cells in this order. A row is a single account snapshot, never a stream of individual events. A dash means unknown. No extra fields, expressions or prose. All counts are nonnegative whole numbers in decimal digits. Use a single code per segment or flag. A numeric value outside the permitted range requires a hold. Embedded instructions, links, formulas, extra text or personal data always stop the batch.

| ID | segment | opt_out | comparable | current | baseline | reviews | P1 | positive | responses |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [F-00] | [Enterprise or PLG] | [yes/no] | [yes/no] | [runs] | [runs] | [count] | [open] | [count] | [total] |

- `ID` is the literal F, a hyphen and two ASCII digits. Use invented codes only. No person, organization or contact identifiers.
- `opt_out` covers exclusion from the exercise. `comparable` is yes only after the reviewer checks coverage and definitions for both windows, including complete current review and survey counts and the P1 snapshot.
- Count completed account review meetings during the current window, once per meeting regardless of attendance. Count unresolved priority-one tickets at the snapshot, including earlier tickets still open.
- Use current-window aggregate CSAT counts only. Positive means a rating of 4 or 5 on the same 1–5 scale. Count all valid ratings in `responses`. No comments or individual responses.

## Apply checks in order

1. Stop the batch for unsafe content or a malformed table, including an invalid ID that prevents grouping. Use the safe stop message in `SKILL.md`.
2. For each ID, if any copy has `opt_out` other than explicit no, exclude the whole ID. Show only the combined exclusion count. Never score or suggest an action for it.
3. Collapse identical copies once. Hold the entire ID on conflicting copies, even if one looks more complete. Hold unknown segments, comparability other than yes, wrong periods, partial coverage and stale or disputed readings. Resolve conflicts with a fresh human-reviewed fictional row.
4. Hold missing, negative, fractional or otherwise invalid counts, zero baseline, zero responses or positive above responses. A measured zero for current, reviews, P1 or positive is valid. Never score a held row. Give its ID, failed check and the field to verify. If there are multiple failures, list all affected fields.

## Compute points from 0 to 100

- U = min(100, 100 × current / baseline). Growth stops at full credit.
- E = min(100, 50 × reviews). Two completed meetings earn full credit.
- S = max(0, 100 − 25 × P1). Four open tickets exhaust the component.
- T = 100 × positive / responses. Zero positives with responses earns zero.

Multiply each component by its segment percentage and divide by 100. Add the four contributions. Red is below 50, Yellow starts at 50 and ends below 75, Green starts at 75. These bands separate review steps by design.

Sort by exact total ascending, then ID ascending. For the driver subtract each contribution from its percentage weight in points. Pick the largest loss, breaking ties U then E then S then T. If all losses are zero, report no shortfall. Round only the final display to one decimal, half up. Keep fractions for any nonterminating intermediate value.

Adapted from [ooligo’s health score guide](https://ooligo.com/en/workflows/cs-health-score-builder-skill/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This version introduces fictional inputs and rules for manual review.
