# Answer key for the fictional LIME design review

Complete [checklist.md](checklist.md) first. Check only the printed
fictional example by hand. Keep the results on paper. Nothing here
authorizes account changes, alerts, outreach or a churn prediction.

## Source and comparison

The contract register owns `2026-06-30` for LIME. Its note retires the
CRM copy dated `2026-06-29`. A later date alone proves nothing.

Keep `B1` at 70 completed exports for 1–7 April 2026 UTC. The rolling
total of 60 overlaps the current week. It would make a loss of 14 look
like a loss of 4 in the second edition.

## Count the seven boxes

- `R1 6/7 48 HOLD`. The eight rows sum to 70. Subtract 12 for day 15
  outside the window and 10 for the second copy of day 10. Days 08–13
  give 10 + 8 + 10 + 6 + 8 + 6 = 48. Day 14 is unknown. A smaller
  sample cannot establish a weekly drop.
- `R2 7/7 56 DROP`. The late report brings the total to 48 + 8 = 56.
  The loss is 14 out of 70, exactly 20%. Equality qualifies.
- `R3 7/7 57 CLEAR`. The correction replaces 8 with 9. The loss is
  13 out of 70, below 20%. Usage is still lower than the baseline.

Expect three historical editions of one comparison. Only R3 is current.
Replaying R2 changes neither the history nor the current decision.

## Sample design note

Reject all three assumptions in the draft.

- A stale copy can disagree with the owner. Check which source has
  authority over the renewal date and why the other copy differs.
- Counting rows hid a missing day. Require a box for every UTC date.
  In R1 the open question was how many exports belonged to 14 April.
- Arrival order would let R2 displace the correction. Check the
  revision ID, the supporting counts and the reason for the change.
  R3 accounts for one completed export missing from the first report.

## Separate trials

- Add a confirmed 0 for day 14 to the original sample. `DROP` with
  seven days and 48 exports. The zero supplies evidence of coverage.
- Keep both 10 and 9 for day 10 in one edition. `STOP` for conflict.
- Remove renewal ownership. `STOP` even if the usage counts agree.
- Remove a day from B1. `STOP` without substituting the rolling total.
- Change R2 without a new edition ID. `STOP` and preserve history.

Check both source choices, all three lines and the replay for six
matches. For each miss, mark the first box or assumption that differs.
Keep the separate trials outside this score.

Adapted by ooligo from the [workflow guide](https://ooligo.com/en/workflows/cursor-rules-cs-ops/)
under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
