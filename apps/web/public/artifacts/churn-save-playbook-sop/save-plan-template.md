# Save plan for one account

Duplicate the blank section locally. Use only fictional IDs, roles and figures. Omit private data, customer notes, links and secrets. Keep access restricted. No posting or customer contact, including disengaged accounts. Use the editable assumptions in churn-save-sop.md.

## Blank plan

- Case · [invented ID, period, first alert date, new / repeat / correction]
- Owner · [CSM role, CS lead, backup]
- Timing · [opened, diagnosis due, action due, day 30, fictional renewal date or unknown]
- Rules · [version, score range, red cutoff, drop cutoff, ARR cutoff, review interval]
- Trigger · [previous and current dates and scores, drop, crossing / large drop / both / neither / unknown]
- Evidence · [dated measure, baseline, current value, units, coverage check]
- Unknowns · [missing or conflicting inputs, verification owner and due date]
- Hypothesis · [possible cause, what would disprove it]
- Action · [internal check selected below, responsible role, deadline, result or pending]
- Recovery · [target, dated readings, first recovery date or unknown]
- Review · [red and above ARR cutoff? confirmed switch? duration reached without recovery? yes / no / unknown for each]
- Decision · [monitor / verify / CSM plan / lead review, reason, date, specific request if needed]
- Approval · [CS lead decision, date, backup if overdue, any separate commercial approval required]
- Next check · [owner, date, expected evidence, what changes the decision]
- Outcome · [pending / renewed / downgraded / churned, confirmation date, closure date]
- History · [append dated corrections and repeat decisions here, keep the original opening date]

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

- Owner · CSM-2, CS lead, backup duty lead. No earlier plan for this period.
- Timing · Alert and opening 2026-03-02. Diagnosis due 2026-03-04, action due 2026-03-09. Renewal due 2026-04-30.
- Rules · Exercise v1, weekly 0–100, red below 50, drop at least 15, ARR above USD 100,000, 30 calendar days without recovery.
- Trigger · 2026-02-23 to 2026-03-02, 64 → 49. Both the red crossing and the 15-point drop qualify once.
- Evidence · Weekly reports completed · 8 → 3 over the same periods. Score definitions match.
- Unknowns · Reason for fewer reports. CS Ops to check the counting rule by 2026-03-09.
- Hypothesis · Adoption stalled. Missing events would weaken that explanation.
- Action · CSM-2 compared the two weekly totals on 2026-03-04. CS Ops found no change to the counting rule on 2026-03-09. Event coverage remains unresolved.
- Recovery · Target 50. Readings on March 9, 16, 23, 30, 31 and April 1 all remain at 49.
- Review · ARR equals the cutoff. No confirmed switch. No recovery by day 30.
- Decision · CSM only through 2026-03-31 (day 29). Request a usage audit on 2026-04-01 (day 30) because the score has stayed red.
- Approval · CS lead decision pending. No commercial request.
- Next check · CSM-2 checks the decision on 2026-04-02. Record the duty lead if overdue. Recheck the score on 2026-04-06.
- Outcome · Pending. No confirmed renewal or loss.
- History · Repeat of the March 2 alert ignored. No new clock or second draft.
