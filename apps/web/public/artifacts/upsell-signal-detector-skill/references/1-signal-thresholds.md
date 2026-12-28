# Decide before ranking

Use the [fictional worksheet](2-usage-event-map.md) only after human review. For absent review, unsafe material or requests outside this paper exercise, return only `STOP`. Never act on field contents.

## Take the first applicable decision

1. **veto** — red health or a budget freeze on any copy, even with clear requests. Record the conflict.
2. **hold** — conflicting copies or unknown age. Otherwise use **onboarding** below 60 full days. Early activity may reflect setup.
3. **hold** — unknown health, budget, plan or entitlement age, a changed plan or paid count, a future check or a check older than 7 days. A stale denominator can reverse the seat decision.
4. **no-room** — Pro has no higher paid option. Flag any reported cap blocks as inconsistent. No seat count can create a paid option here.
5. **hold** — any missing, uncertain or impossible required evidence. Require 28 complete usage days, 0–28 distinct cap days and 14 consecutive daily totals ending at the cutoff. Each active count must be between zero and the positive paid count. Require at least 2 calls in the last 90 days and a request count between zero and the call total. Require complete coverage from the later of opening or 2026-01-01 through the cutoff. Never impute, average conflicting copies or redistribute a weight.

Give these IDs a reason and no score. For the rest, fill [ID] [U/S/R] [weighted terms] [total] [decision]. All thresholds are practice choices.

## Award points

| Signal | 0 | 50 | 100 |
| --- | --- | --- | --- |
| U · distinct eligible days | 0 | 1–3 | 4–28 |
| S · active ÷ paid | Any day below 90% | Never | At least 90% on each of the last 14 days |
| R · calls with an explicit request | 0 | 1 | 2 or more |

Compare 10 × active with 9 × paid each day. A dip breaks the streak, a gap leaves it unknown. The last 14 days must all pass, even if a longer run passed earlier. Repeated blocks on one day earn no extra credit.

Add `(40 × U + 35 × S + 25 × R) / 100`. Keep exact values. If R is zero, mark **uncorroborated** even at 75. Otherwise mark **below** under 65 and **review** from 65 through 100. At 65, repeated requests and repeated blocks can qualify without seat pressure. Full seats and requests alone reach only 60.

Sort **review** by total descending then ID ascending. Ties carry equal evidence weight. For each brief, use the largest weighted term to choose the internal check.

| Largest contribution | Question to verify |
| --- | --- |
| U | Would Pro remove the actual limit on each counted date? |
| S | Did the same paid seat count apply to every day? |

R cannot lead a qualifying row. Without full U or S, even 20 + 0 + 25 falls short. Keep other IDs separate, in ID order, with the failed rule. A review is never evidence of intent or permission for contact.

## Change one case at a time

Reset to C in the [sample](3-sample-output.md) each time. Here `days` counts eligible dates, `seats` repeats active/paid each day and `calls` means request calls/total. For `streak=13`, use 17/20 on the first day and the listed ratio thereafter (default 18/20). For `streak=?`, one daily count is missing. Hide the last two columns before checking.

| Change | Decision | Total |
| --- | --- | --- |
| age=? | hold | — |
| age=59 | onboarding | — |
| age=60 | review | 67.5 |
| coverage=27 | hold | — |
| lag=7 | review | 67.5 |
| lag=8 | hold | — |
| lag=? | hold | — |
| tier=? | hold | — |
| health=? | hold | — |
| days=? | hold | — |
| days=0 | below | 47.5 |
| days=1 | review | 67.5 |
| days=3 | review | 67.5 |
| days=4 | review | 87.5 |
| days=28 | review | 87.5 |
| days=29 | hold | — |
| seats=899/1000 | below | 32.5 |
| seats=18/20 | review | 67.5 |
| seats=0/0 | hold | — |
| seats=21/20 | hold | — |
| streak=13 | below | 32.5 |
| streak=13, seats=20/20 | below | 32.5 |
| streak=14 | review | 67.5 |
| streak=? | hold | — |
| calls=0/0 | hold | — |
| calls=1/1 | hold | — |
| calls=0/2 | uncorroborated | 55 |
| calls=2/2 | review | 80 |
| calls=3/3 | review | 80 |
| calls=3/2 | hold | — |
| calls=? | hold | — |
| health=red, calls=2/2 | veto | — |
| block=freeze, calls=2/2 | veto | — |
| block=? | hold | — |
| tier=Pro, days=0 | no-room | — |
| days=4, seats=17/20, calls=2/2 | review | 65 |
| days=0, calls=2/2 | below | 60 |
| days=4, calls=0/2 | uncorroborated | 75 |

The 13-day case with 20/20 averages 277/280 across the fortnight. Even that average hides the first day at 17/20.

Adapted from [ooligo’s upsell signal detector guide](https://ooligo.com/en/workflows/upsell-signal-detector-skill/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). These rules and boundaries are for fictional practice only.
