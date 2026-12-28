# Human review playbook

Use the tier to choose who checks a fictional account and the largest weighted loss to choose what to inspect. Every result stays pending human review. Propose one internal check per scored row. No messages, assignments, live updates, reminders or automated decisions.

## Select the review

| Result | Human review |
| --- | --- |
| Red | CSM and CS Ops independently recompute the row and compare the largest losses. |
| Yellow | CSM checks the driver against the supplied counts, then recomputes the total. |
| Green | CSM verifies the boundary and any weak component before accepting the arithmetic. |
| Hold | CS Ops checks the flagged field. Reconsider only with a corrected synthetic row. |
| Excluded | Count once without a row, owner, score, tier or check. |

For a scored row, flag **mixed** if any component is zero while another is 100. Show both inputs and retain the calculated tier. A verified zero and a high reading can coexist. Contradictory values for the same field require a hold instead.

## Choose a question

- **Usage** — Did both 28-day counts cover the same completed runs and filters? Compare the two totals.
- **Engagement** — How many reviews actually finished inside the window? Remove cancellations and duplicate meeting counts.
- **Support** — Were the P1s still open at the cutoff? Do not substitute tickets created during the window.
- **Sentiment** — How many ratings were 4 or 5 out of all responses? Check the scale and denominator.
- **No shortfall** — Verify any cap against the original counts and confirm that all components earned full credit.

If a check reveals a data conflict, withdraw the score and hold the row. Never adjust a component by intuition.

## Fill one draft per eligible account

- Snapshot and version [date UTC, version] · account [fictional ID] · segment [segment]
- Evidence [current / baseline, reviews, open P1, positive / responses]
- Components [U, E, S, T] · contributions [four terms] · exact sum [points]
- Display [points] · tier [band] · mixed signals [evidence or none]
- Driver [largest loss in points and observed counts, or none] · unknowns [gaps]
- Check [one question] · reviewer [role only] · decision [pending]

For a hold use just [ID] · [reason] · [field to verify]. Keep stopped batches and excluded accounts out of the worksheet.

Adapted from [ooligo’s health score guide](https://ooligo.com/en/workflows/cs-health-score-builder-skill/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This version introduces fictional inputs and rules for manual review.
