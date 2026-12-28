# Save plan for one account

Duplicate the blank section locally. Use only fictional IDs, roles and figures. Omit private data, customer notes, links and secrets. Keep access restricted. No posting or customer contact, including disengaged accounts. Use the editable assumptions in churn-save-sop.md.

## Blank plan

- Case · [invented case ID, scoring period, first alert date, new / repeat / correction]
- Owner · [CSM role, CS lead, backup]
- Rules · [approved version, score range and cycle, red cutoff, drop threshold, ARR cutoff, duration, business calendar and deadlines]
- Timing · [opening date, action selection due, duration review date from opening, fictional renewal date or unknown]
- Diagnosis due · [YYYY-MM-DD from first alert]
- Diagnosis completed · [actual YYYY-MM-DD when the CSM first documented the diagnosis, pending or unknown]
- Trigger · [previous and current dates and scores, drop, crossing / large drop / both / neither / unknown]
- ARR band · [as of date, below / equal to / above approved cutoff or unknown]
- Evidence · [dated measure, baseline, current value, units, coverage check]
- Unknowns · [missing or conflicting inputs, verification owner and due date]
- Hypothesis · [possible cause, what would disprove it]
- Action · [internal check, selection date, responsible role, deadline, dated result or pending]
- Recovery · [target, dated readings, first recovery date or unknown]
- Review · [review date, red and above ARR cutoff? confirmed switch? duration reached without recovery? yes / no / unknown for each, dated basis for any confirmation]
- Decision · [monitor / verify / CSM plan / lead review, reason, date, specific request if needed]
- Approval · [request date, due date, CS lead decision or pending, decision date and reason, backup if overdue, separate commercial approval required?]
- Next check · [owner, date, expected evidence, what changes the decision]
- Outcome · [pending / renewed / downgraded / churned, confirmation date, closure date]
- History · [append dated corrections and repeat decisions here, keep the original opening date]

Count this case once in the week of its diagnosis due date. Only a documented completion on or before that date counts as on time. Never use the opening, action or approval date to fill a missing completion date.

## Choose an internal check

- Adoption stall · Compare completion counts and measurement coverage.
- Champion change · Check whether the documented role has changed.
- Value gap · Compare the agreed goal with the last measured result.
- Competitive displacement · Distinguish an alternative under review from a confirmed switch.
- Budget change · Flag for the commercial owner. No automatic discounts or changes without manual approval.
- Product gap · Check the documented requirement. Promise no delivery date.
- Unknown · Have CS Ops verify the inputs before selecting a cause.

A repeat stays on this plan. Keep missing values unknown. If any escalation rule holds, prepare one local slack-escalation-template.md draft. A CS lead must review it manually. Nothing is sent.

## Fictional plan · F-17

- Case · F-17, weekly reading 2026-03-02. First alert 2026-03-02, new case.
- Owner · CSM-2, CS lead, backup duty lead. No earlier plan for this period.
- Rules · Exercise v1, weekly 0–100, red below 50, drop at least 15, ARR above USD 100,000, 30 calendar days without recovery. Monday to Friday, no holidays. Allow 2 business days to diagnose, 5 to select a check and 1 for verification or lead review.
- Timing · Opened 2026-03-02. Select a check by 2026-03-09. Duration review 2026-04-01. Renewal due 2026-04-30.
- Diagnosis due · 2026-03-04
- Diagnosis completed · 2026-03-04
- Trigger · 2026-02-23 to 2026-03-02, 64 → 49. Both the red crossing and the 15-point drop qualify once.
- ARR band · ARR equals the cutoff at opening and at the 2026-04-01 review.
- Evidence · Weekly reports completed · 8 → 3 over the same periods. The health scores have matching definitions and complete inputs. The separate report counts still need a coverage check.
- Unknowns · Reason for fewer reports. CSM-2 checks whether the lead assigned a coverage audit on 2026-04-02.
- Hypothesis · Adoption stalled. Missing events would weaken that explanation.
- Action · CSM-2 selected a counting rule check on 2026-03-05. CS Ops found no rule change by the agreed check date of 2026-03-09. Event coverage remains unresolved.
- Recovery · Target 50. Readings on March 9, 16, 23, 30, 31 and April 1 all remain at 49.
- Review · 2026-04-01. Revenue test fails at equality. No confirmed switch. No recovery by day 30.
- Decision · CSM only through 2026-03-31 (day 29). Request a usage audit on 2026-04-01 (day 30) because the score has stayed red.
- Approval · Requested 2026-04-01, due 2026-04-02. CS lead decision pending. No commercial request.
- Next check · CSM-2 checks the decision on 2026-04-02. Record the duty lead if overdue. Recheck the score on 2026-04-06.
- Outcome · Pending. No confirmed renewal or loss.
- History · Repeat of the March 2 alert ignored. No new clock or second draft. For 2026-03-02 through 2026-03-08, this plan contributes 1 on-time diagnosis and 1 plan due.
