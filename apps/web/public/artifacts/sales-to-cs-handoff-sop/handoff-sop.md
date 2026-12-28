# Sales to Customer Success · English handoff SOP

Use this for a new sale moving from an account executive (AE) to a Customer Success manager (CSM). For a renewal or expansion, use the existing account plan. Rehearse offline with invented IDs and figures. No customer contact, calls, messages, imports or changes to live systems.

## Set up one limited-access record

Limit access to the AE, assigned CSM and any reviewers who need it. Use paper or a local document. Read handoff-fields.csv as a manual worksheet. It creates no properties and enforces no rules. In local_field, enter only a plain-text label for each field_key or use the key itself. Keep keys fixed. The example column is fictional. Store case values separately below, without personal contact details, private links or credentials.

- Case ID · [ ]    AE · [ ]    Assigned CSM · [ ]    CS lead · [ ]    Backup CSM · [ ]
- Calendar · [time zone, workdays, holidays]    Close date · [leave blank while blocked]
- Review windows · [acknowledgment by business day 1, joint review by business day 3]

## AE prepares the record before close

Fill in all eight required entries. Compare each value with its source and add the source ID and check date. For a structured value, verify every part.

- executive_sponsor · [budget owner role ID]
- day_to_day_champion · [adoption lead role ID]
- why_they_bought · [specific task or cost that triggered the purchase]
- success_metric · [event, target, population, deadline]
- promised_in_deal · [extra deliverable, exclusions, responsible role, due date, approval and agreed scope references with dates, or checked negative]
- contracted_scope · [order ID, seats, product / SKU, ARR and currency, start date, renewal date]
- technical_environment · [CRM, warehouse, sign-in method, launch integrations and dependencies]
- known_risks · [risk, mitigation and owner, or checked negative]

Optional context can stay blank. Omit a recording if access is uncertain.

- call_recordings · [permitted internal reference only]
- decision_timeline · [dates, decisions and role IDs relevant to scope]

## Decide whether to proceed

1. The AE compares the signed scope, commitments agreed with the customer and implementation approvals. Only promises and risks allow a checked negative (no extra commitments or no known risks after review). State what is absent, who checked which sources and when. In a separate case, AE-5 verified on 2026-03-05 that order O-2 and decision log N-6 account for all commitments. Nothing extra was promised. Silence alone proves nothing.
2. Hold for verification if an owner, access or any required value is missing, vague, stale, disputed or unsupported. Reject placeholders such as N/A. A missing optional field alone never blocks. Resolve conflicting evidence even if it comes from an optional note.
3. The AE records the gap, verifier and due date. Preserve the first decision. Add the correction and evidence, then repeat the checks. If the CSM or backup is missing, the CS lead assigns one. The AE marks the handoff ready and records the close date only after all checks pass.

- Decision log · [date, hold or ready, key, reason, verifier, due date, correction, evidence, recheck date]

## CSM checks the transfer

Use the agreed calendar. Count close as day 0 and skip nonworking days. Calculate both deadlines from close. Use slack-handoff-template.md only as an optional local reminder. Never send it.

1. The CSM compares the promise with the agreed summary and the internal approval. By the acknowledgment deadline, record a dated acknowledgment or return the discrepancy to the AE. A reaction or draft proves nothing.
2. By the joint review deadline, the AE and CSM confirm scope, exclusions, risks and the next step in the same record. Budget 15 minutes. A written review is enough. The CSM accepts only after resolving discrepancies and then owns kickoff preparation. Keep each delivery owner responsible for their commitment.
3. On a new conflict, pause acceptance and kickoff preparation. The AE corrects the entry and the CSM checks it again. Keep the original close date and deadlines. For a missed deadline, record the delay and have the CS lead assign cover. Never backdate a review.

- Acknowledgment · [due, actual date, CSM, promise checked, decision]
- Joint review · [due, actual date, AE and CSM, risks, acceptance or open issue]
- Next step · [owner, task, due date, pending or completed]

## Fictional rehearsal

Copy the examples in the worksheet into D-42. Use AE-7, CSM-3, lead CS-1 and backup CS-2. Assume UTC, Monday through Friday and no holidays. First replace promised_in_deal with a weekly scheduled export. Order O-8 covers 24 RPT-1 seats only. At USD 50 per seat per month the ARR is USD 14,400. The branch target is 18 of 24 (75%).

Hold on 2026-03-06. AE-7 must verify the export with OPS-2 that day.

Approval P-4 covers one sample CSV export from OPS-2 by 2026-03-13. The delivery summary agreed with the customer (R-9) confirms the same limit. Scheduled delivery is excluded. If R-9 is missing or contradicts P-4, stay on hold. Here the two sources agree. Restore the worksheet value, recheck all eight required entries and record Friday 2026-03-06 as close. Leave the recording blank.

CSM-3 checks P-4 against R-9 and acknowledges on Monday 2026-03-09, day 1. Tuesday 2026-03-10 is day 2. At the written review on Wednesday 2026-03-11, day 3, both confirm the exclusion. CSM-3 accepts and plans to verify who can cover for CH-2 on 2026-03-12. Delivery and adoption are still pending.

For the week of 2026-03-09 through 2026-03-15, count each case due for acknowledgment once. Divide acknowledgments completed by their deadline by all due. D-42 alone gives 1/1. A Tuesday acknowledgment gives 0/1. Late, missing and undated acknowledgments stay in the denominator. With nothing due, report no cases due.
