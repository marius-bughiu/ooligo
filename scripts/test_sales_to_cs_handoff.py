"""Offline checks for the handoff kit. Run with python3 scripts/test_sales_to_cs_handoff.py."""

import csv
import re
import unittest
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SLUG = "sales-to-cs-handoff-sop"
BUNDLE = ROOT / "apps/web/public/artifacts" / SLUG
SOP, FIELDS, DRAFT = "handoff-sop.md", "handoff-fields.csv", "slack-handoff-template.md"

# A local mapping must survive edits to display labels and row order.
REQUIRED = {
    "executive_sponsor": "role_reference",
    "day_to_day_champion": "role_reference",
    "why_they_bought": "text",
    "success_metric": "text",
    "promised_in_deal": "text",
    "contracted_scope": "structured",
    "technical_environment": "text",
    "known_risks": "text",
}
OPTIONAL = {"call_recordings": "restricted_reference", "decision_timeline": "text"}
LOCALES = {
    # Download language, hold, correction, acknowledgment day, internal review day
    "en": ("English", "Hold D-42", "Correction", "Monday", "Wednesday"),
    "es": ("inglés", "Detén D-42", "Corrección", "Lunes", "Miércoles"),
    "pt-BR": ("inglês", "Suspenda D-42", "Correção", "Segunda-feira", "Quarta-feira"),
    "de": ("Englisch", "Stopp für D-42", "Korrektur", "Montag", "Mittwoch"),
    "fr": ("anglais", "Suspendez D-42", "Correction", "Lundi", "Mercredi"),
    "ja": ("英語", "D-42 を保留", "修正", "（月）", "（水）"),
}


def read(name):
    return (BUNDLE / name).read_text(encoding="utf-8")


def business_days(start, count):
    while count:
        start += timedelta(days=1)
        if start.weekday() < 5:
            count -= 1
    return start.isoformat()


class HandoffTest(unittest.TestCase):
    def matching_line(self, text, *markers):
        matches = [line for line in text.splitlines() if all(m in line for m in markers)]
        self.assertEqual(len(matches), 1, markers)
        return matches[0]

    def test_manual_worksheet(self):
        self.assertTrue((BUNDLE / FIELDS).is_file(), FIELDS)
        with (BUNDLE / FIELDS).open(encoding="utf-8", newline="") as source:
            reader = csv.reader(source, strict=True)
            self.assertEqual(next(reader), [
                "field_key", "label", "data_type", "required", "owner",
                "verification", "example", "local_field",
            ])
            rows = list(reader)
        for row in rows:
            self.assertEqual(len(row), 8, row)
        self.assertCountEqual([row[0] for row in rows], [*REQUIRED, *OPTIONAL])
        for row in rows:
            key, label, kind, required, owner, check, example, local = row
            with self.subTest(key=key):
                self.assertEqual(kind, (REQUIRED | OPTIONAL)[key])
                self.assertEqual(required, "yes" if key in REQUIRED else "no")
                self.assertEqual(owner, "AE")
                self.assertEqual(local, "")
                self.assertTrue(all(v.strip() for v in (label, check, example)))
                for cell in row:
                    self.assertNotRegex(cell, r"^\s*[=+@-]|[\r\n\t@]|://|\b\d{7,}\b")
        examples = {row[0]: row[6] for row in rows}
        scope = examples["contracted_scope"]
        for value in ("O-8", "24 seats", "RPT-1", "USD 50 per seat per month", f"USD {24 * 50 * 12} ARR",
                      "start 2026-03-09", "renewal 2027-03-09"):
            self.assertIn(value, scope)
        self.assertRegex(examples["success_metric"], r"18 of 24 branches.*2026-04-03")
        self.assertRegex(examples["promised_in_deal"], r"P-4.*R-9.*OPS-2.*one sample.*2026-03-13.*excluding scheduled")

    def test_procedure_and_draft(self):
        self.assertTrue(BUNDLE.is_dir(), SLUG)
        self.assertCountEqual([p.name for p in BUNDLE.iterdir()], [SOP, FIELDS, DRAFT])
        procedure = read(SOP)
        required, optional = procedure.split("Optional context")
        for text, keys in [(required, REQUIRED), (optional, OPTIONAL)]:
            self.assertCountEqual(re.findall(r"^- (\w+_\w+) · \[", text, re.M), keys)
        for marker in (FIELDS, DRAFT, "creates no properties", "Hold for verification",
                       "no extra commitments", "no known risks", "N/A", "day 0",
                       "weekly scheduled export", "R-9 is missing or contradicts P-4",
                       "Scheduled delivery is excluded", "Monday 2026-03-09", "Wednesday 2026-03-11"):
            self.assertIn(marker, procedure)
        draft = read(DRAFT)
        self.assertIn("Never post", draft)
        self.assertIn("limited-access record", draft)
        self.assertEqual(draft.split("## Blank")[1].split("## Fictional")[0].strip(),
                         "[Case ID] · [CSM code] · Review the record and acknowledge by [YYYY-MM-DD].")
        self.assertEqual(draft.split("## Fictional example")[1].split("## Before")[0].strip(),
                         "D-42 · CSM-3 · Review the record and acknowledge by 2026-03-09.")
        for text in (procedure, draft):
            self.assertNotRegex(text, r"https?:|mailto:|@|<\w|\]\(")

    def test_localized_downloads(self):
        for locale, (language, *_) in LOCALES.items():
            with self.subTest(locale=locale):
                page = ROOT / "content/workflows" / locale / f"{SLUG}.mdx"
                _, meta, body = page.read_text(encoding="utf-8").split("---\n", 2)
                for line in (f"slug: {SLUG}", f"canonical_slug: {SLUG}", f"locale: {locale}",
                             "tools_used: [hubspot, slack]", "roles: [csm, ae]",
                             "verticals: [customer-success]", "artifact_type: sop", "human_tested: false"):
                    self.assertIn(line, meta.splitlines())
                links = re.findall(r'<a href="([^"]+)" download="([^"]+)">([^<]+)</a>', body)
                self.assertCountEqual([name for _, name, _ in links], [SOP, FIELDS, DRAFT])
                for path, name, label in links:
                    self.assertEqual(path, f"/artifacts/{SLUG}/{name}")
                    self.assertIn(language, label)
                    self.assertTrue((BUNDLE / name).is_file())
                self.assertNotRegex(body, r"apps/web/public|<script|<form|@|#cs-handoffs")

    def test_rehearsal(self):
        close = date.fromisoformat("2026-03-06")
        self.assertEqual(close.weekday(), 4)
        ack, late, review = [business_days(close, n) for n in (1, 2, 3)]
        for locale, (_, hold, correction, monday, wednesday) in LOCALES.items():
            with self.subTest(locale=locale):
                page = ROOT / "content/workflows" / locale / f"{SLUG}.mdx"
                text = page.read_text(encoding="utf-8")
                blocked = self.matching_line(text, hold)
                fixed = self.matching_line(text, correction, "P-4", "R-9")
                self.assertLess(text.index(blocked), text.index(fixed))
                for marker in (close.isoformat(), "O-8", "AE-7", "OPS-2"):
                    self.assertIn(marker, blocked)
                for marker in (close.isoformat(), "OPS-2", "CSV", "2026-03-13"):
                    self.assertIn(marker, fixed)
                self.matching_line(text, monday, ack, "CSM-3", "P-4", "R-9")
                self.matching_line(text, wednesday, review, "AE-7", "CSM-3", "OPS-2")
                for marker in (late, "UTC", "N/A", "field_key", "promised_in_deal", "local_field"):
                    self.assertIn(marker, text)
                self.matching_line(text, ack, "2026-03-15", "1/1", "0/1")
                scope = self.matching_line(text, "O-8", "RPT-1", "24 × 50 × 12", "2027-03-09")
                self.assertIn(str(24 * 50 * 12), re.sub(r"[.,\s]", "", scope))
                target = self.matching_line(text, "18", "24", "2026-04-03")
                self.assertIn(f"{18 * 100 // 24}%", re.sub(r"\s", "", target))
                reminder, = re.findall(r"^\*\*D-42 · CSM-3 · (.+)\*\*$", text, re.M)
                self.assertIn(ack, reminder)
                self.assertNotRegex(reminder, r"USD|ARR|P-4|R-9|SP-1|CH-2|CSV|O-8|OPS-2|/|@")


if __name__ == "__main__":
    unittest.main()
