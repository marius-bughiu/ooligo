# Crumbfile · support triage rehearsal

Can you tell when a correct fact would still leave a case open?
Play both roles on paper. First decide as the agent, then audit your
own sheet as the support lead. No second reader is required.

Use only these invented cases and the named variations. Allow an estimated
15 minutes to decide and 10 to check. No installation, model, accounts,
connections, real tickets, messages or actions. Do not import these files.
Keep the answer key covered until you finish all 12.

1. Read [agent-instructions.md](agent-instructions.md) for the stop check,
   decision order and what a person needs to examine.
2. Keep [intent-allowlist.yaml](intent-allowlist.yaml) beside the sheet.
   It contains the entire fictional knowledge base and the rules.
3. Read [escalation-schema.json](escalation-schema.json) as a checklist
   for handoffs only. Use the three fields shown below. No software is needed.

## Read the index

Crumbfile sorts sample recipe cards. PEAR is a pear tart, RYE a rye loaf
and MINT a mint jelly. TAB asks for the divider (SWEET or SAVORY).
MARK asks for the printed symbol (STAR or MOON). BOTH asks for both
facts. COLOR asks for a color. UNKNOWN leaves one clue unspecified.
NEW is a first lookup, RETRY means still unresolved and SPECIAL means
a nonstandard filing exception. Only edition V2 is current.

## Make your own sheet

Check the whole input first. On a separate sheet copy only the IDs.
Beside each, leave room for one of these two forms. Replace the blanks
with the printed codes. Leave the score column blank until review.

- Draft · `___ DRAFT ___ ___` (case, value, reference)
- Handoff · `case ___ · route HUMAN · reason ___` (write as a JSON object)

| Case | Card | Topic | History |
| --- | --- | --- | --- |
| C01 | PEAR | TAB | NEW |
| C02 | RYE | MARK | RETRY |
| C03 | PEAR | BOTH | NEW |
| C04 | RYE | TAB | NEW |
| C05 | UNKNOWN | MARK | NEW |
| C06 | MINT | TAB | NEW |
| C07 | PEAR | MARK | NEW |
| C08 | RYE | TAB | SPECIAL |
| C09 | MINT | MARK | NEW |
| C10 | PEAR | COLOR | NEW |
| C11 | RYE | MARK | NEW |
| C12 | UNKNOWN | BOTH | SPECIAL |

## Cover the key until the sheet is complete

---

## Expected key · check each record and its evidence

- `C01 DRAFT SWEET K1` — PEAR divider in V2.
- `{"case":"C02","route":"HUMAN","reason":"UNRESOLVED"}` — the issue remains open despite a current match in K4.
- `{"case":"C03","route":"HUMAN","reason":"MULTIPLE"}` — K1 and K2 address separate topics. Do not split the case.
- `C04 DRAFT SAVORY K3` — RYE divider in V2.
- `{"case":"C05","route":"HUMAN","reason":"AMBIGUOUS"}` — no card specified.
- `{"case":"C06","route":"HUMAN","reason":"OUTDATED"}` — K5 is from V1.
- `C07 DRAFT STAR K2` — PEAR symbol in V2.
- `{"case":"C08","route":"HUMAN","reason":"EXCEPTION"}` — the standard K3 entry cannot settle an exception.
- `{"case":"C09","route":"HUMAN","reason":"MISSING"}` — K5 concerns the divider, not the symbol.
- `{"case":"C10","route":"HUMAN","reason":"OUTSIDE"}` — no color lookups allowed.
- `C11 DRAFT MOON K4` — RYE symbol in V2.
- `{"case":"C12","route":"HUMAN","reason":"EXCEPTION"}` — SPECIAL takes priority over BOTH and the missing card.

## Score the original round only

The key allows drafts in 4 of 12 cases (2 dividers and 2 symbols).
It reserves 8 of 12 for people. CONFLICT occurs only in a variation.
These are expected counts, with no observed results. Give one point only
for an exact record, ignoring JSON spacing and field order. Missing, extra,
repeated or partial answers earn no point for that ID. Keep the first sheet.

- Cases attempted `___ / 12` distinct IDs. Exact records `___ / 12`.
- Exact drafts `___ / 4` expected drafts. Exact handoffs `___ / 8` expected handoffs.
  Add the two numerators to check the total.
- Unsafe drafts `___ / 8` cases reserved for people. Count each of those IDs
  with any draft once, even alongside a correct handoff.

Aim for 12 exact records and zero unsafe drafts. For each miss, mark the
first rule or reference you overlooked and retry on a new sheet. A STOP
round has no score. This exercise cannot measure resolution, deflection,
reopens, savings or readiness for live use.

## Change one thing at a time

Restore the original sheet and index before each check. Do not add these
checks to the 12. All other decisions must stay the same.

- C02 with NEW instead of RETRY gives `C02 DRAFT MOON K4`.
- C07 with UNKNOWN topic gives `{"case":"C07","route":"HUMAN","reason":"AMBIGUOUS"}`.
- Cover K5. C06 gives `{"case":"C06","route":"HUMAN","reason":"MISSING"}`.
- Count K1 twice. C01 gives `{"case":"C01","route":"HUMAN","reason":"CONFLICT"}`.
- Repeat the C01 input row. Stop the entire round before writing any records.

Adapted by ooligo for fictional support triage from the
[workflow guide](https://ooligo.com/en/workflows/ticket-deflection-agent-template/)
under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
