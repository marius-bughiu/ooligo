# Churn-save SOP

Use this offline procedure to decide who owns the next check after a health score falls. Start with the fictional case below. Keep one local copy of save-plan-template.md per open case. Use slack-escalation-template.md only for a leadership decision.

Use invented IDs, role codes and synthetic figures. Keep the files in restricted local storage. Exclude customer identifiers, messages, contracts, private links, credentials and raw exports. No integrations, posts or customer contact. Leave disengaged accounts alone.

## Set the rules before the first alert

The CS lead approves a dated version of these settings. The entries in brackets are editable example values. Use the approved version recorded on each plan for all checks, including follow-up.

- Version and approval date · [version, date, lead role]
- Score · [weekly, whole numbers from 0 to 100, higher is healthier]
- Red · [below 50]. Large drop · [at least 15 points in one cycle]
- High revenue · [annual recurring revenue strictly above USD 100,000]
- Unrecovered plan · [at least 30 elapsed calendar days from opening]
- Deadlines · [2 business days from the first alert to open and diagnose, 5 to select a check, 1 to verify a disputed or missing score, 1 from a request to a lead decision]
- Owners and calendar · [CSM role, CS lead, backup lead, Monday to Friday with no holidays in this exercise]

Count elapsed days starting the day after each event. Use the approved business calendar for deadlines and calendar days for the recovery window. Test changes on a fresh copy. Keep the original settings and dates on existing plans.

## Triage once

1. Match the case ID and scoring period. A replay adds no plan, deadline or draft. For a correction, retain the earlier decision, date the change and recompute. Append later readings to the open plan without resetting its clock.
2. Check both dates, scale, formula and coverage against the approved scoring cycle. Missing, stale, invalid or conflicting scores mean unknown. Pause the comparison and give CS Ops the approved verification deadline. Never substitute zero or infer a crossing. Keep existing reviews due.
3. Subtract the current score from the previous score. A crossing means the score went from at or above the approved red cutoff to below it. Open a plan for a crossing or a fall of at least the approved drop threshold in one cycle. Both together still open one plan. Otherwise monitor at the next reading. Recheck open plans even without a new trigger.
4. The CSM calculates the diagnosis and action selection deadlines from the first alert using the approved settings. If no CSM is assigned, the CS lead owns the check until they assign one. Open the plan by the diagnosis deadline and record the actual opening date.
5. Date the actual diagnosis when the CSM first records the observation and a tentative cause, or an unknown cause with a verification owner and deadline. Leave missing dates unknown. Record the selection date and result of the internal check separately.

## Decide at opening and at every review

For an open plan, escalate for manual CS lead review if any condition holds.

- The current score is below the approved red cutoff AND ARR is strictly above the approved revenue cutoff. Record the relative band only. Equality fails the revenue test.
- A switch to a competitor is confirmed. A suspicion is insufficient.
- The time since opening has reached or exceeded the approved duration without recovery. For a red start, the recovery target is the approved red cutoff. Otherwise use the pre-drop score. A valid reading at or above the target after opening establishes recovery.

Record unknowns separately. Missing ARR blocks only the revenue test. Gaps in the recovery history block the duration test. A verified independent reason still counts. With no verified reason, retain the CSM and set a dated check for missing facts. If recovery is verified, retire the duration test for this episode.

For escalation, write one local draft with the request date and the decision needed. Record “none yet” if immediate review comes before an action. Calculate the lead’s due date from the request using the approved decision window. The lead manually approves or declines and dates the decision. If overdue, record the backup lead as reviewer. The CSM keeps ownership and dates the next check.

No automatic discounts. Only an authorized commercial owner can approve a change in terms manually, outside this procedure. The draft authorizes no sharing, outreach or commitments.

## Follow through

Add the approved duration to the opening date. Check the plan on that approved review date even if it falls between readings. At each scheduled reading and review, record the score or unknown, check result, owner and next date. Record recovery separately. Close only with a dated confirmed outcome (renewed, downgraded or churned). Keep an unknown outcome pending. Remove local copies when the approved retention period ends.

At the end of each week, count each plan whose diagnosis was due that week once. Divide the number with a recorded diagnosis completed on or before its deadline by that count. Late, pending and unknown completions stay in the denominator only. Flag missing due dates for correction before reporting. If none were due, report “none due” without a percentage.

## Fictional rehearsal

Use the original example settings for F-17. On 2026-03-02, CSM-2 saw 64 → 49, a 15-point drop into red below 50. Weekly reports completed · 8 → 3. ARR equals the cutoff of USD 100,000. There is no confirmed switch. Open one plan that day. At USD 101,000 instead, the same red score warrants immediate review.

For 2026-03-02 through 2026-03-08, only F-17 was due. CSM-2 recorded the diagnosis on its due date, 2026-03-04. That counts as 1/1 on time. Move completion to 2026-03-05 and the result becomes 0/1. A repeated alert adds nothing to either count.

With the original ARR, 49 at every check and no recovery, day 29 stays with CSM-2. On 2026-04-01 (day 30), draft a request for a usage audit. The CS lead decision is pending. CSM-2 checks on 2026-04-02. No renewal result is known.

Try 64 → 50 (monitor), 65 → 50 (plan only) and 50 → 49 (plan only) at the original ARR on opening. Hide the previous score and pause for verification. A duplicate of the original alert changes nothing.

Raise the cutoff to USD 101,000. At that ARR, F-17 now stays with the CSM on opening. Restore the original rules and change the day 30 reading to 50. The duration test no longer applies. With a confirmed competitor switch, escalate even if ARR is unknown.

Try 64 → 59 on a fresh case at the original ARR. With red below 50, monitor the five-point drop. With red below 60, open one plan for the crossing. Recovery now requires at least 60. A move from 64 to exactly 60 stays outside red.
