# Churn-save SOP

Use this offline procedure to decide who owns the next check after a health score falls. Start with the fictional case below. Keep one local copy of save-plan-template.md per open case. Use slack-escalation-template.md only for a leadership decision.

Use invented IDs, role codes and synthetic figures. Keep the files in restricted local storage. Exclude customer identifiers, messages, contracts, private links, credentials and raw exports. No integrations, posts or customer contact. Leave disengaged accounts alone.

## Set the rules before the first alert

The CS lead approves the assumptions and records any edits here. All thresholds and deadlines are editable examples.

- Version and approval date · [version, date, lead role]
- Score · [weekly, whole numbers from 0 to 100, higher is healthier]
- Red · [below 50]. Large drop · [at least 15 points in one cycle]
- High revenue · [annual recurring revenue strictly above USD 100,000]
- Unrecovered plan · [at least 30 elapsed calendar days from opening]
- Deadlines · [2 business days to diagnose, 5 to select a check, 1 for a lead decision]
- Owners · [CSM role, CS lead, backup lead, business calendar]

If the cutoffs change, rerun the boundary cases before adopting the new rule. Retain the original rule version with open decisions.

## Triage once

1. Match the case ID and scoring period. A replay adds no plan, deadline or draft. For a correction, retain the earlier decision, date the change and recompute. Append later readings to the open plan without resetting its clock.
2. Check both dates, scale, formula and coverage. Missing, stale, invalid or conflicting scores mean unknown. Ask CS Ops to verify internally by the next business day. Never substitute zero or infer a crossing. Keep existing reviews due.
3. Subtract the current score from the previous score. Open a plan if the previous score was at least 50 and the current score is below 50, or if the drop is at least 15. Both together still open one plan. Otherwise monitor at the next reading. Recheck open plans even without a new trigger.
4. The CSM opens and diagnoses within 2 business days of the alert. Put the measured change beside a tentative cause. Choose an internal check from the plan by business day 5. Count the alert date as day 0 for these deadlines. If no CSM is assigned, the CS lead owns the check until they assign one.

## Decide at opening and at every review

For an open plan, escalate for manual CS lead review if any condition holds.

- The current score is red AND ARR is above the cutoff. Equality alone fails the revenue test.
- A switch to a competitor is confirmed. A suspicion is insufficient.
- At least 30 calendar days have passed since opening without recovery. For a red start, recovery means reaching 50. For a non-red start, use the pre-drop score. Check the dated history against that target.

Record unknowns separately. Missing ARR blocks only the revenue test. Gaps in the recovery history block the duration test. A verified independent reason still counts. With no verified reason, retain the CSM and set a dated check for missing facts. If recovery is verified, retire the duration test for this episode.

For escalation, write one local draft with the decision needed and a deadline. Record “none yet” if immediate review comes before an action. The lead checks the evidence and manually approves or declines the request within 1 business day. If overdue, record the backup lead as reviewer. The CSM keeps ownership and dates the next check.

No automatic discounts. Only an authorized commercial owner can approve a change in terms manually, outside this procedure. The draft authorizes no sharing, outreach or commitments.

## Follow through

At the next weekly reading and on day 30, record the score, check result, owner and next date. If the score recovers, record recovery separately. Close only with a dated confirmed outcome (renewed, downgraded or churned). Keep an unknown outcome pending. Remove local copies when the approved retention period ends.

## Fictional rehearsal

F-17 opened on 2026-03-02. CSM-2 saw 64 → 49, a 15-point drop into red. Weekly reports completed · 8 → 3. ARR equals the cutoff. There is no confirmed switch. Keep one plan with the CSM. At USD 101,000 instead, the same red score warrants immediate review.

With the original ARR, 49 at every check and no recovery, day 29 stays with CSM-2. On 2026-04-01 (day 30), draft a request for a usage audit. The CS lead decision is pending. CSM-2 checks on 2026-04-02. No renewal result is known.

Try 64 → 50 (monitor), 65 → 50 (plan only) and 50 → 49 (plan only) at the original ARR on opening. Hide the previous score and pause for verification. A duplicate of the original alert changes nothing.

Raise the cutoff to USD 101,000. At that ARR, F-17 now stays with the CSM on opening. Restore the original rules and change the day 30 reading to 50. The duration test no longer applies. With a confirmed competitor switch, escalate even if ARR is unknown.
