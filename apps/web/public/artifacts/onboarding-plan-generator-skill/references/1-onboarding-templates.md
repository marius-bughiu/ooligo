# Milestones for a reviewed simulation

Choose one table by ID. These are candidate steps, never evidence of scope. Replace the short labels, offsets, dependencies and role codes together in a reviewed copy. Keep IDs stable across all three references. Add a row only for an observable result in the reviewed brief.

Calendar card · [start YYYY-MM-DD] · [as of YYYY-MM-DD] · [zone] · [working weekdays] · [closed dates or explicitly none]

Scope card per row · [ID] · [observable result] · [source code] · [internal task, proposed objective or explicit commitment] · [required prior ID or none] · [constraints or none]

Commitment card · [ID] · [exact limit and exclusions] · [owner code] · [deadline YYYY-MM-DD] · [internal decision ID and date] · [matching agreement ID and date] · [reviewer code and review date]

## SMB

One branch, one manually transferred sample. The coverage check must precede the sample because the only operator might be absent.

| ID | Phase | Milestone | Role | After | Offset |
| --- | --- | --- | --- | --- | --- |
| S1 | Prepare | Review cover for the operator | CSM | none | 3 |
| S2 | Deliver | One manual sample CSV | OPS | S1 | 4 |
| S3 | Verify | First matching branch report | BRANCH | S2 | 5 |

## Enterprise

Pilot one group before expanding. A pilot that passes its check can deliver value even while broader rollout is on hold.

| ID | Phase | Milestone | Role | After | Offset |
| --- | --- | --- | --- | --- | --- |
| E1 | Scope | Freeze pilot field list | LEAD | none | 0 |
| E2 | Prepare | Map pilot fields | ENG | E1 | 2 |
| E3 | Pilot | Reconcile pilot totals | ANALYST | E2 | 4 |
| E4 | Expand | Review second group readiness | LEAD | E3 | 6 |

## Check the sequence

Each offset is a nonnegative integer from contract start, never from the preceding row. Day 0 is the literal start, even on a closed day. Count eligible local dates strictly after it for positive offsets. A zero-offset task on a closed day needs review. Keep all dates unchanged on a hold.

Use one immediate predecessor per row in these templates. Order rows by dependency. A successor needs at least the next working day after its predecessor's target **and** any committed deadline. Check additional constraints in the brief, including availability and earliest start. Hold for an unknown or omitted prerequisite, a cycle, a changed sequence, or a gap too short for the required work. Never move a promise or compress a phase to make it fit.

For a new pattern, fill in [template ID] · [ID, phase, label, role, after, offset per row] · [reason for each gap]. Check the first-value rule and owner map again before use.
