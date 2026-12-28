# What the rows can establish

Use only rows that passed the worksheet checks. For each statement, write down the outcome it explains and the IDs that directly support it. If the rows disagree about the relevant fact, leave that claim open. Without both endpoints, keep the observations but leave the duration, cause of lateness and extra delay unknown.

| Question | Evidence required | Limit |
| --- | --- | --- |
| Was acceptance late? | DONE linked to DUE. Subtract the deadline from the acceptance time in UTC minutes. | ESC records when the team raised the issue. It cannot replace either endpoint. |
| What prevented acceptance at the deadline? | For a confirmed delay, HOLD must explicitly connect the missing kickoff date to the block at that DUE. | A blank date alone would establish no cause. Without the direct link, record unknown. |
| What prolonged the hold? | WAIT must explicitly describe extra waiting, link to that HOLD and precede DONE. | No row measures how many minutes the wait added. Never split the total between causes. |
| What else could explain the initial delay? | List a possible competing explanation separately and specify what direct observation would distinguish it. | A later WAIT cannot show that a scheduling clash blocked the original acceptance. |
| What remains unknown? | Name the unobserved step or disputed evidence. | CHECK says a review occurred. It cannot establish what changed, who acted or why a date was absent. |

## Challenge the draft

- **Confusing a symptom with a cause.** Cover ESC. If the explanation disappears, check whether you cited the escalation itself as proof.
- **Turning a gap into a conclusion.** Remove HOLD. Set its dependents aside too. A measurable delay can survive without an explanation.
- **Mistaking a proposal for a fact.** Give the reviewer a paper test and a predicted result. Leave the proposed date outside the observed timeline. Never attribute fault or claim the check happened.

For each claim fill in “___ explains ___ because row ___ explicitly connects them. Removing ___ would leave ___ unknown.” If the sentence needs a fact missing from the sheet, keep the claim out of the findings.

## Try a single change

Start each round with the original example. Cover the answer columns, make the indicated change on paper and repeat the human input check. “Unknown” means the evidence no longer supports that finding. The two evidence columns give the row that directly explains the delay or its extension.

| Remove ID | Add row | Usable IDs in order | Minutes late | Blocker | Extension |
| --- | --- | --- | --- | --- | --- |
| E02 | - | E01 E03 E05 | 45 | Unknown | Unknown |
| E04 | - | E01 E02 E03 E05 | 45 | E02 | Unknown |
| E03 | - | E01 E02 E04 E05 | 45 | E02 | E04 |
| - | E05 09:44 DONE E01 | E01 E02 E03 E04 | Unknown | Unknown | Unknown |
| E02 | E02 09:00 HOLD E08 | E01 E03 E05 | 45 | Unknown | Unknown |
| E04 | E04 09:45 WAIT E02 | E01 E02 E03 E05 | 45 | E02 | Unknown |
| E04 | E04 09:10 CHECK E02 | E01 E02 E03 E04 E05 | 45 | E02 | Unknown |

Remove all copies of the indicated ID. A dash in either change column means leave that step out. In the last round, recording a review says nothing about whether it prolonged the hold.

Adapted from [ooligo’s escalation RCA guide](https://ooligo.com/en/workflows/escalation-rca-skill/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This version uses an invented handoff for a paper exercise.
