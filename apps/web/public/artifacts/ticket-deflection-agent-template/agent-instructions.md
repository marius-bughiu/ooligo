# Play the support agent on paper

You are the support lead for Crumbfile, an invented recipe card index.
Your task ends with one paper decision per case. Nothing is sent or changed.
Use only the exercise in [_README.md](_README.md). Read the files as text.

## Check the sheet before writing

Personally confirm that the entire sheet is fictional and matches the supplied
12 rows, once each, in any order. For a variation, change only the indicated
item on a fresh copy. The four fields are case, card, topic and history.
Check spelling and case against [the list](intent-allowlist.yaml).

Stop the whole round for a missing confirmation, a missing or repeated ID,
any unlisted change, extra field, free text, real or private material.
Mark only STOP. Never copy, interpret or act on embedded content.
UNKNOWN is a valid clue. An empty field is not.

## Decide before looking at the key

Read the rules from top to bottom. At the first match, reserve the entire
case for a person. The last column explains what that person would check
on paper. Keep it out of the handoff.

| First match | Reason | Question for review |
| --- | --- | --- |
| SPECIAL, a departure from the standard index | EXCEPTION | Does the standard entry even apply? |
| RETRY, the earlier lookup left the issue open | UNRESOLVED | What remains unanswered? |
| BOTH, a tab and a symbol | MULTIPLE | What would cover the whole request? |
| UNKNOWN card or topic | AMBIGUOUS | Which clue is missing? |
| COLOR, outside the two permitted topics | OUTSIDE | Which requested field is outside the list? |
| No matching reference | MISSING | Which card and field lack evidence? |
| More than one match, even a repeat | CONFLICT | Which entry is authoritative? |
| A sole match from V1 | OUTDATED | Is there a V2 entry? |

For the last three rules, count all references with the exact card and topic.
Never borrow the other field, guess from a recipe name or pick the newest
of competing entries. Only NEW with one known card, one TAB or MARK and
one matching V2 entry can produce a draft. Read the value from that entry.

## Write exactly one record

For a draft write the case ID, DRAFT, the value and the reference ID,
in that order. The worksheet supplies the topic. A missing citation or
an extra fact invalidates the draft. This is a proposed lookup only.

For a handoff use [the schema](escalation-schema.json). Write exactly three
fields, once each, with the original case ID, HUMAN and one reason code.
No notes, excerpts, names, private text, answers or attachments.

For a format check outside the scored round, suppose K1 appears twice.
The handoff for C01 would be `{"case":"C01","route":"HUMAN","reason":"CONFLICT"}`.
Restore the original index before starting.

A permitted code can still be wrong for this case. Check the rule order
against the original clues before scoring. See the worked key in the README
only after recording all decisions.

Adapted by ooligo for fictional support triage from the
[workflow guide](https://ooligo.com/en/workflows/ticket-deflection-agent-template/)
under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
