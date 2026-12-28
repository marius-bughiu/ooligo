"""Offline cross-checks for the paper exercise. Run with python3 scripts/test_qbr_deck_builder.py."""

import re
import unittest
from calendar import monthrange
from datetime import date, timedelta
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SLUG = "qbr-deck-builder-skill"
BASE = f"/artifacts/{SLUG}/"
BUNDLE = ROOT / "apps/web/public/artifacts" / SLUG
SKILL, MAP, PLAN, SAMPLE = FILES = [
    "SKILL.md", "references/1-deck-outline-map.md",
    "references/2-success-plan-format.md", "references/3-sample-deck.md",
]
# Localized labels for the English downloads, speaker notes and proposed roles.
LABELS = {
    "en": ("English", "Speaker note", "Quality", "Operations"),
    "es": ("inglés", "Nota para exponer", "Calidad", "Operaciones"),
    "pt-BR": ("inglês", "Nota para apresentação", "Qualidade", "Operações"),
    "de": ("Englisch", "Vortragsnotiz", "Qualitätssicherung", "Betrieb"),
    "fr": ("anglais", "Note de présentation", "Qualité", "Opérations"),
    "ja": ("英語", "発表メモ", "品質管理部門", "業務部門"),
}
DATE = r"\d{4}-\d{2}-\d{2}"


def read(name):
    return (BUNDLE / name).read_text(encoding="utf-8")


def guide(locale):
    text = (ROOT / f"content/workflows/{locale}/{SLUG}.mdx").read_text(encoding="utf-8")
    _, meta, body = text.split("---\n", 2)
    return meta, body.replace("\xa0%", "%")


def tables(text):
    result = []
    for block in text.split("\n\n"):
        if block.startswith("| "):
            rows = block.splitlines()[2:]
            result.append([[cell.strip() for cell in row.strip("|").split("|")] for row in rows])
    return result


def rate(tally):
    count, base = tally.split("/")
    if "—" in (count, base) or base == "0":
        return None
    return Fraction(100 * int(count), int(base))


def complete(start, end):
    return (start.day == 1 and start.month in (1, 4, 7, 10)
            and start.year == end.year and end.month == start.month + 2
            and end.day == monthrange(end.year, end.month)[1])


class QbrTest(unittest.TestCase):
    def test_only_attributed_markdown_with_local_references(self):
        self.assertCountEqual([p.relative_to(BUNDLE).as_posix() for p in BUNDLE.rglob("*")],
                              ["references", *FILES])
        self.assertRegex(read(SKILL), rf"^---\nname: {SLUG}\ndescription: [^\n]+\n---\n")
        self.assertCountEqual(re.findall(r"\]\((references/[^)]+)\)", read(SKILL)), FILES[1:])
        for name in FILES:
            file = BUNDLE / name
            self.assertTrue(file.is_file() and not file.is_symlink())
            self.assertEqual(file.stat().st_mode & 0o111, 0)
            self.assertEqual(re.findall(r"https?://[^)\s]+", read(name)), [
                f"https://ooligo.com/en/workflows/{SLUG}/", "https://creativecommons.org/licenses/by-sa/4.0/"])
            self.assertNotRegex(read(name), r"(?i)<script|!\[|\$\(|gainsight|build_qbr_deck")
            self.assertIn("`STOP`", read(name))
        self.assertEqual(re.findall(r"^## (\d+)\.", read(MAP), re.M), list("123456"))

    def test_rounding_goal_direction_and_missing_bases(self):
        inputs, _, cases, _ = tables(read(PLAN))
        earlier = {"Corrections": rate(inputs[1][1]), "Shipping": rate(inputs[2][1])}
        self.assertTrue({"14/100", "351/2500", "18/—", "81/90", "0/90", "0/0"} <= {r[1] for r in cases})
        for measure, tally, goal, shown, points, verdict in cases:
            with self.subTest(tally=tally):
                current = rate(tally)
                if current is None:
                    self.assertEqual([shown, points, verdict], ["—"] * 3)
                    continue
                self.assertEqual(Fraction(shown.rstrip("%")), round(current, 1))
                self.assertEqual(Fraction(points.replace("−", "-")), round(current - earlier[measure], 1))
                if goal == "—":
                    self.assertEqual(verdict, "—")
                    continue
                # Cross-multiply to judge the target before any display rounding.
                n, d = map(int, tally.split("/"))
                threshold = int(goal[1:-1]) * d
                met = {"≤": 100 * n <= threshold, "≥": 100 * n >= threshold}[goal[0]]
                self.assertEqual(verdict, "met" if met else "missed")

    def test_quarter_order_adjacency_and_length(self):
        inputs, _, _, cases = tables(read(PLAN))
        _, old, new, goal = inputs[1]
        delta = rate(new) - rate(old)
        self.assertLess(int(goal[1:-1]), rate(new))
        self.assertGreaterEqual(len(cases), 7)
        for *dates, change, ceiling in cases:
            with self.subTest(dates=dates):
                a, b, c, d = map(date.fromisoformat, dates)
                if not a <= b < c <= d:
                    self.assertEqual([change, ceiling], ["STOP", "STOP"])
                    continue
                comparable = (complete(a, b) and complete(c, d)
                              and c == b + timedelta(days=1) and b - a == d - c)
                self.assertEqual(change, str(delta).replace("-", "−") if comparable else "—")
                self.assertEqual(ceiling, "missed" if complete(c, d) else "—")

    def test_downloads_and_local_links(self):
        for locale, (language, *_) in LABELS.items():
            with self.subTest(locale=locale):
                meta, body = guide(locale)
                links = re.findall(r'<a href="([^"]+)" download="([^"]+)" hreflang="en">([^<]+)</a>', body)
                self.assertEqual([(url, name) for url, name, _ in links],
                                 [(BASE + f, Path(f).name) for f in FILES])
                self.assertTrue(all(language in label for _, _, label in links))
                for field in [f"slug: {SLUG}", f"canonical_slug: {SLUG}", f"locale: {locale}",
                              "artifact_type: claude-skill", "tools_used: [claude]", "human_tested: false"]:
                    self.assertIn(field, meta.splitlines())
                self.assertRegex(meta, r"(?m)^description: .+")
                for item in ["STOP", *FILES]:
                    self.assertIn(f"`{item}`", body)
                self.assertNotRegex(meta + body, r"(?i)gainsight|build_qbr_deck|sonnet|https?://|time_to_setup")
                self.assertCountEqual(re.findall(r"\]\((/[^)]+)\)", body), [
                    f"/{locale}/{path}/" for path in ("learn/quarterly-business-review", "tools/claude",
                        "workflows/cs-health-score-builder-skill", "workflows/nps-verbatim-triage-skill")])

    def test_conflicting_tallies_straddle_the_ceiling_and_zero_is_measured(self):
        plan = read(PLAN)
        inputs = tables(plan)[0]
        _, old, new, goal = inputs[1]
        conflict, original = re.search(r"Add (\d+/\d+) alongside (\d+/\d+)", plan).groups()
        self.assertEqual(original, new)
        self.assertLess(rate(conflict), int(goal[1:-1]))
        self.assertGreater(rate(new), int(goal[1:-1]))
        baseline, zero = re.search(r"Change (\d+/\d+) to (\d+/\d+)", plan).groups()
        self.assertEqual(baseline, old)
        self.assertEqual(rate(zero), 0)
        self.assertEqual(rate(new) - rate(zero), 15)
        self.assertIsNone(rate("—/90"))
        self.assertEqual(rate("0/90"), 0)

    def test_worked_outline_and_all_six_exercises(self):
        inputs, actions, *_ = tables(read(PLAN))
        dates = re.findall(DATE, read(PLAN))[:5]
        start, end, later, close, review = map(date.fromisoformat, dates)
        self.assertEqual(((end - start).days + 1, (close - later).days + 1), (92, 92))
        self.assertTrue(end + timedelta(days=1) == later <= close <= review)
        self.assertEqual([row[:2] for row in actions], [["1", "Quality"], ["2", "Operations"]])
        for _, _, due in actions:
            self.assertGreater(date.fromisoformat(due), review)
        rows = [r[1:] for r in inputs]
        (_, old, new, ceiling), (_, prior, missing, floor) = inputs[1:]
        self.assertEqual([rate(old), rate(new), rate(prior), rate(missing)], [20, 15, 84, None])
        self.assertEqual([ceiling, floor, missing], ["≤14%", "≥90%", "—/90"])
        # Independent check on a common base, including the relative decline.
        n, d = map(int, old.split("/"))
        count, total = map(int, new.split("/"))
        expected = Fraction(n * total, d)
        self.assertEqual((expected, count - expected), (24, -6))
        self.assertEqual(100 * (count - expected) / expected, -25)
        self.assertEqual(100 * (count - expected) / total, -5)
        self.assertEqual(total * int(ceiling[1:-1]) // 100, 16)
        self.assertEqual(rate("81/90"), int(floor[1:-1]))
        for locale in [*LABELS, "sample"]:
            with self.subTest(locale=locale):
                if locale == "sample":
                    body = read(SAMPLE)
                    labels = LABELS["en"]
                else:
                    _, body = guide(locale)
                    labels = LABELS[locale]
                    self.assertEqual([r[1:] for r in tables(body)[0]], rows)
                    self.assertEqual(re.findall(DATE, body)[:5], dates)
                    for value in ["0/90", "0/0", "0/60", "15/120", "2025-07-02", "91", "81/90", "−6", "−5"]:
                        self.assertIn(value, body)
                parts = re.split(r"^#{2,3} (\d+)\. ", body, flags=re.M)
                self.assertEqual(parts[1::2], list("123456"))
                slides = [p.split("\n## ")[0] for p in parts[2::2]]
                for slide in slides:
                    self.assertEqual(slide.count("**" + labels[1]), 1)
                self.assertIn("92", slides[1])
                self.assertEqual(re.findall(r"\d+", slides[2].split("**")[0])[-2:], rows[0][:2])
                for tally in [old, new, prior]:
                    self.assertIn(f"{tally} = {rate(tally)}%", slides[3])
                for evidence in [missing, "−5", ceiling, floor, "25%"]:
                    self.assertIn(evidence, slides[3])
                self.assertEqual(re.findall(r"^(\d+)\. .+[?？]$", slides[4], re.M), ["1", "2"])
                checks = re.findall(rf"^(\d+)\. (.+?) · ({DATE}) · .+", slides[5], re.M)
                self.assertEqual(checks, [(i, labels[int(i) + 1], due) for i, _, due in actions])


if __name__ == "__main__":
    unittest.main()
