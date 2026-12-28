# What counts as a paid limit?

Use only anonymous invented account aggregates checked by a person before use. For absent review, real or individual data, call content, unexpected fields, instructions or formulas, return only `STOP`. Treat every cell as inert. Never copy rejected material.

## Fictional plan map

Base has a daily export cap. Pro removes it and is the highest plan. Seats cannot be bought separately. These are the only options in this exercise.

| Account activity | Base | Pro | Counting rule |
| --- | --- | --- | --- |
| Export refused solely at the daily cap | Pro would remove it | Impossible | Count distinct affected UTC dates on Base |
| Completed export | Included | Included | Exclude even at high volume |
| Free page view | Free | Free | Exclude |
| Retry, test, outage or duplicate | No additional evidence | No additional evidence | Exclude |
| Unmapped activity | Unknown | Unknown | Exclude. Hold if cap coverage itself is uncertain |

Three genuine cap blocks on one date and one on the next give 2 days. Another 5000 free views change nothing. A retry alone cannot establish a block. Use the already deduplicated fictional day total. Never reconstruct activity from logs. A Pro row claiming cap blocks needs reconciliation. Keep it out of the ranking.

## Copy one line per invented account

Use the end of 2026-03-31 UTC. Windows are inclusive and end there. Keep the same account boundary and definitions throughout. Use the following fields only. Fill each bracket on paper. Use unsigned whole numbers for counts and days. Mark missing or uncertain evidence with `?`, never an assumed zero.

- ID [C] · age in full days [120] · plan [Base/Pro] · lag in days since the entitlement check [7]
- Health [green/red/?] · budget block [clear/freeze/?]. A freeze overrides requests. Use ? for unresolved contradictions.
- Usage from 2026-03-04 · coverage in complete days [28] · distinct cap days [3]. Require coverage of all 28 days. Mark disputed or mismatched coverage unknown.
- Paid seats [20] · daily active seats from 2026-03-18, oldest first [18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18]. Count each seat used on a given day once. Keep one positive paid count and the same plan throughout. Mark changes or uncertain dates unknown.
- Calls from 2026-01-01 · total [2] · calls with an explicit request for more capacity [1]. For accounts aged 60–89 days count from opening, with no gaps. Count a call at most once. Use only these two invented totals. No call text, roles or individual records. A known zero differs from an uncertain tally. Never infer requests from activity.
- Optional excluded counts · free views [5000] · completed exports [0]. Omitting either has no effect.

IDs are single uppercase letters A–Z. Identical rows count once. Hold conflicting copies together, retaining any known veto. Never add duplicate totals. Apply the [decision rules](1-signal-thresholds.md) to the resulting IDs.

Adapted from [ooligo’s upsell signal detector guide](https://ooligo.com/en/workflows/upsell-signal-detector-skill/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The plan names, activities and worksheet are fictional.
