"""Offline fixture checks. Run with python3 scripts/test_onboarding_plan.py (no model)."""

import csv
import re
import unittest
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SLUG = "onboarding-plan-generator-skill"
BUNDLE = ROOT / "apps/web/public/artifacts" / SLUG
TEMPLATES, ROSTER, VALUE = (
    "references/1-onboarding-templates.md",
    "references/2-owner-roster.md",
    "references/3-ttv-definition.md",
)
CSV = "onboarding-plan.csv"
FILES = ["SKILL.md", TEMPLATES, ROSTER, VALUE, CSV]
LANGUAGE = {"en": "English", "es": "inglés", "pt-BR": "inglês",
            "de": "Englisch", "fr": "anglais", "ja": "英語"}


def read(name):
    return (BUNDLE / name).read_text(encoding="utf-8")


def rows(name, key):
    """Read data rows of the Markdown tables by first-column ID."""
    return [[cell.strip() for cell in line.strip("|").split("|")]
            for line in read(name).splitlines() if re.match(rf"^\| (?:{key}) \|", line)]


def target(start, offset, closed=()):
    day = date.fromisoformat(start)
    while offset > 0:
        day += timedelta(days=1)
        if day.weekday() < 5 and day.isoformat() not in closed:
            offset -= 1
    return day.isoformat()


class OnboardingPlanTest(unittest.TestCase):
    def test_text_bundle(self):
        self.assertCountEqual([p.relative_to(BUNDLE).as_posix()
                               for p in BUNDLE.rglob("*") if p.is_file()], FILES)
        for name in FILES:
            self.assertFalse((BUNDLE / name).is_symlink())
            self.assertNotRegex(read(name), r"(?m)^```!|!`|<script|<form")
        opening, metadata, body = read("SKILL.md").split("---\n", 2)
        self.assertEqual(opening, "")
        self.assertRegex(metadata, r"^name: onboarding-plan-generator\ndescription: \S[^\n]+\n$")
        self.assertCountEqual(re.findall(r"\]\((references/[^)]+)\)", body),
                              [TEMPLATES, ROSTER, VALUE])

    def test_templates_and_enterprise_calendar(self):
        self.assertTrue((BUNDLE / TEMPLATES).is_file())
        roles = {r[0] for r in rows(ROSTER, "[A-Z]+")}
        definitions = rows(VALUE, "SMB|Enterprise")
        self.assertEqual([r[:2] for r in definitions], [["SMB", "S3"], ["Enterprise", "E3"]])
        for prefix, offsets in [("S", [3, 4, 5]), ("E", [0, 2, 4, 6])]:
            milestones = rows(TEMPLATES, prefix + r"\d+")
            self.assertEqual([int(r[5]) for r in milestones], offsets)
            previous = "none"
            for index, (key, phase, label, role, after, _) in enumerate(milestones, 1):
                self.assertEqual(key, f"{prefix}{index}")
                self.assertEqual(after, previous)
                self.assertIn(role, roles)
                for text in (phase, label):
                    self.assertRegex(text, r'^[A-Za-z][A-Za-z0-9", ]*\Z')
                previous = key

        def pilot_day(n):
            return target("2026-03-12", n, {"2026-03-16"})

        assignments = [(0, "LEAD-8"), (2, "ENG-8"), (4, "QA-8"), (6, "LEAD-8")]
        expected = [[f"E{i}", str(n), pilot_day(n), owner]
                    for i, (n, owner) in enumerate(assignments, 1)]
        self.assertEqual(rows(VALUE, r"E\d+"), expected)
        self.assertIn(pilot_day(5), read(VALUE))

    def test_worksheet_matches_draft(self):
        self.assertTrue((BUNDLE / CSV).is_file())
        with (BUNDLE / CSV).open(encoding="utf-8", newline="") as source:
            header, *plan = csv.reader(source, strict=True)
        self.assertEqual(header, [
            "id", "phase", "milestone", "owner_role", "owner", "after", "target_date",
            "committed_date", "is_ttv_milestone", "scope_ref", "approval_ref", "agreement_ref", "status",
        ])
        self.assertEqual(plan, rows("SKILL.md", r"S\d+"))
        self.assertEqual(read("SKILL.md").split("```csv\n")[1].split("```")[0], read(CSV))
        # Parse the escaping example as a single field, including its comma.
        original, encoded = re.search(r'encode `([^`]+)` as `([^`]+)`', read("SKILL.md")).groups()
        self.assertEqual(list(csv.reader([encoded], strict=True)), [[original]])
        self.assertEqual(len(plan), 3)
        for row in plan:
            self.assertEqual(len(row), len(header))
            for cell in row:
                if cell:
                    self.assertRegex(cell, r'^[A-Za-z][A-Za-z0-9_", -]*\Z|^\d{4}-\d{2}-\d{2}\Z')
        self.assertEqual([r[4] for r in plan], ["CSM-3", "OPS-2", "OWNER_TBD"])
        self.assertEqual([r[7:] for r in plan], [
            ["", "no", "H-1", "", "", "DRAFT"],
            ["2026-03-13", "no", "P-4", "P-4", "R-9", "DRAFT"],
            ["", "yes", "L-1", "", "", "HOLD"],
        ])
        steps = rows(TEMPLATES, r"S\d+")
        self.assertEqual(len(plan), len(steps))
        for row, step in zip(plan, steps):
            self.assertEqual(row[:4], step[:4])
            self.assertEqual(row[5], step[4])
            self.assertEqual(row[6], target("2026-03-09", int(step[5])))

    def test_localized_downloads_and_rehearsal(self):
        start = "2026-03-09"
        dates = [target(start, n) for n in (3, 4, 5)]
        delayed = [target(start, n, {dates[0]}) for n in (3, 4, 5)]
        self.assertGreater(delayed[1], "2026-03-13")
        for locale, language in LANGUAGE.items():
            with self.subTest(locale=locale):
                page = ROOT / "content/workflows" / locale / (SLUG + ".mdx")
                _, meta, body = page.read_text(encoding="utf-8").split("---\n", 2)
                for field in (f"slug: {SLUG}", f"canonical_slug: {SLUG}", f"locale: {locale}",
                              "verticals: [customer-success]", "artifact_type: claude-skill",
                              "tools_used: [claude, rocketlane]", "roles: [csm, onboarding-manager]",
                              "human_tested: false"):
                    self.assertIn(field, meta.splitlines())
                links = re.findall(r'<a href="([^"]+)" download="([^"]+)">([^<]+)</a>', body)
                self.assertCountEqual([path for path, _, _ in links],
                                      [f"/artifacts/{SLUG}/{name}" for name in FILES])
                for path, filename, label in links:
                    self.assertEqual(filename, Path(path).name)
                    self.assertIn(language, label)
                    self.assertTrue((ROOT / "apps/web/public" / path.lstrip("/")).is_file())
                for marker in ("~/.claude/skills/onboarding-plan-generator/", "`/onboarding-plan-generator`",
                               "https://code.claude.com/docs/en/skills", f"/{locale}/workflows/sales-to-cs-handoff-sop/",
                               "D-42", start, "UTC", "SCOPE_TOO_THIN", "NEEDS_INPUT", "UTF-8",
                               "`=`", "`+`", "`-`", "`@`"):
                    self.assertIn(marker, body)
                self.assertRegex(body, r"2026-03-06.*P-4.*R-9.*OPS-2.*2026-03-13.*HOLD")
                for i, owner in enumerate(["CSM-3", "OPS-2", "OWNER_TBD"], 1):
                    self.assertRegex(body, rf"(?m)^- .*S{i}.*{dates[i-1]}.*{owner}")
                self.assertRegex(body, rf"{dates[0]}.*S1.*{delayed[0]}.*S2.*{delayed[1]}.*S3.*{delayed[2]}")


if __name__ == "__main__":
    unittest.main()
