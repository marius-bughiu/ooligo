"""Offline cross-check of the paper exercise. Run with python3 scripts/test_voc_synthesis.py."""

import re
import unittest
from collections import Counter, defaultdict
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SLUG = "voice-of-customer-synthesis-skill"
KIT = ROOT / "apps/web/public/artifacts" / SLUG
SKILL, MAP, POLICY, REPORT = FILES = [
    "SKILL.md", "references/1-source-schema-map.md",
    "references/2-weighting-policy.md", "references/3-report-template.md",
]
# Localized clues in W, C, U order and language labels for the downloads.
LOCALES = {
    "en": ("late", "absent", "unclear", "English"),
    "es": ("demora", "falta", "duda", "inglés"),
    "pt-BR": ("demora", "falta", "dúvida", "inglês"),
    "de": ("spät", "fehlt", "unklar", "Englisch"),
    "fr": ("retard", "manque", "doute", "anglais"),
    "ja": ("遅延", "欠落", "不明", "英語"),
}


def read(name):
    return (KIT / name).read_text(encoding="utf-8")


def guide(locale):
    page = ROOT / f"content/workflows/{locale}/{SLUG}.mdx"
    _, meta, text = page.read_text(encoding="utf-8").split("---\n", 2)
    return meta, text


def tables(text):
    return [[[cell.strip() for cell in line.strip("|").split("|")]
             for line in block.splitlines()[2:]]
            for block in text.split("\n\n") if block.startswith("| ")]


def expand(rows, locale):
    """Expand the actual paper ranges, rejecting overlaps and shifted context."""
    reports = {}
    clues = dict(zip(LOCALES[locale][:3], "WCU"))
    contexts = {"W": ("L", "S"), "C": ("P", "F"), "U": ("—",)}
    for span, letters, clue, context in rows:
        match = re.fullmatch(r"([BQT])([1-9]\d*)(?:–\1([1-9]\d*))?", span)
        if not match:
            raise ValueError(span)
        channel, start, end = match.groups()
        positions = range(int(start), int(end or start) + 1)
        if len(positions) != len(letters.split()) or len(positions) != len(context.split()):
            raise ValueError(span)
        theme = clues[clue]
        for i, token, detail in zip(positions, letters.split(), context.split()):
            pos = f"{channel}{i}"
            if pos in reports or not re.fullmatch("[A-N]", token) or detail not in contexts[theme]:
                raise ValueError(span)
            reports[pos] = token, theme, detail
    return reports


def profiles(reports):
    themes = defaultdict(set)
    accounts = {c: set() for c in "BQT"}
    for pos, (token, theme, _) in reports.items():
        themes[token].add(theme)
        accounts[pos[0]].add(token)
    resolved = {t: next(iter(codes)) if len(codes) == 1 else "U" for t, codes in themes.items()}
    return resolved, [Counter(resolved[t] for t in accounts[c]) for c in "BQT"]


def scores(counts, weights, complete=True):
    denominators = [sum(row.values()) for row in counts]
    if not complete or min(denominators) < 4:
        return None
    return [sum(Fraction(row[theme] * w, n) for row, w, n in zip(counts, weights, denominators))
            / sum(weights) for theme in "WCU"]


class VoiceOfCustomer(unittest.TestCase):
    def test_inert_attributed_files(self):
        self.assertCountEqual([p.relative_to(KIT).as_posix() for p in KIT.rglob("*")],
                              ["references", *FILES])
        self.assertRegex(read(SKILL), rf"^---\nname: {SLUG}\ndescription: [^\n]+\n---\n")
        self.assertCountEqual(re.findall(r"\]\((references/[^)]+)\)", read(SKILL)), FILES[1:])
        for name in FILES:
            file = KIT / name
            self.assertTrue(file.is_file() and not file.is_symlink())
            self.assertEqual(file.stat().st_mode & 0o111, 0)
            self.assertEqual(re.findall(r"https?://[^)\s]+", read(name)), [
                f"https://ooligo.com/en/workflows/{SLUG}/", "https://creativecommons.org/licenses/by-sa/4.0/"])
            self.assertNotRegex(read(name), r"(?i)!\[|<script|<iframe|\$\(|synthesize_voc")
            self.assertIn("`STOP`", read(name))

    def test_six_local_download_sets_and_routes(self):
        titles, descriptions = set(), set()
        for locale, (*_, language) in LOCALES.items():
            with self.subTest(locale=locale):
                meta, text = guide(locale)
                for field in [f"slug: {SLUG}", f"canonical_slug: {SLUG}", f"locale: {locale}",
                              "artifact_type: claude-skill", "tools_used: [claude]", "human_tested: false"]:
                    self.assertIn(field, meta.splitlines())
                titles.add(re.search(r"(?m)^title: (.+)", meta)[1])
                descriptions.add(re.search(r"(?m)^description: (.+)", meta)[1])
                self.assertNotRegex(meta + text, r"(?i)canny|sprig|sonnet|synthesize_voc|time_to_setup|https?://")
                links = re.findall(r'<a href="([^"]+)" download="([^"]+)" hreflang="en">([^<]+)</a>', text)
                self.assertEqual([(url, name) for url, name, _ in links],
                                 [(f"/artifacts/{SLUG}/{f}", Path(f).name) for f in FILES])
                self.assertTrue(all(language in label for _, _, label in links))
                for label in [*FILES, "STOP"]:
                    self.assertIn(f"`{label}`", text)
                self.assertCountEqual(re.findall(r"\]\((/[^)]+)\)", text), [
                    f"/{locale}/{route}/" for route in ("learn/voice-of-the-customer", "tools/claude",
                        "workflows/nps-verbatim-triage-skill", "workflows/escalation-rca-skill")])
        self.assertEqual((len(titles), len(descriptions)), (6, 6))

    def test_reconstruct_every_key_from_the_source_positions(self):
        original = expand(tables(read(MAP))[1], "en")
        resolved, counts = profiles(original)
        self.assertEqual(set(original), {f"{c}{i}" for c, n in zip("BQT", [4, 8, 5]) for i in range(1, n + 1)})
        self.assertEqual([sum(row.values()) for row in counts], [4, 8, 4])
        self.assertEqual(Counter(resolved.values()), {"W": 9, "C": 4, "U": 1})
        self.assertEqual(original["T2"], original["T5"])
        self.assertEqual(original["B4"], original["T2"])
        self.assertEqual(original["B1"], original["Q1"])
        self.assertEqual({pos for pos, (_, _, d) in original.items() if d == "S"}, {"B3", "Q4", "Q5", "T1"})
        self.assertEqual({pos for pos, (_, _, d) in original.items() if d == "F"}, {"Q7", "T4"})
        policy = [list(map(int, row[1:])) for row in tables(read(POLICY))[0]]
        self.assertEqual(policy, [[1, 1, 1, 3], [1, 1, 4, 6]])
        for locale in [*LOCALES, "report"]:
            with self.subTest(locale=locale):
                if locale == "report":
                    text = read(REPORT)
                    tallies, results = tables(text)
                else:
                    _, text = guide(locale)
                    sheet, tallies, results = tables(text)
                    self.assertEqual(expand(sheet, locale), original)
                self.assertEqual(len(tallies), 3)
                for c, row, tally in zip("BQT", counts, tallies):
                    self.assertEqual(re.findall(r"\w+", " ".join(tally[:-3])),
                                     [c, str(sum(pos.startswith(c) for pos in original))])
                    self.assertEqual(tally[-3:], [f"{row[t]}/{sum(row.values())}" for t in "WCU"])
                self.assertEqual([row[0] for row in results], ["1/1/1", "1/1/4", "1/1/2"])
                for (scheme, *shown), expected in zip(results, ["W", "C", None]):
                    weights = list(map(int, scheme.split("/")))
                    calculated = scores(counts, weights)
                    self.assertEqual(list(map(Fraction, shown[:3])), calculated)
                    self.assertEqual(sum(calculated), 1)
                    w, c, u = calculated
                    self.assertEqual("W" if w > c + u else "C" if c > w + u else None, expected)
                # Recount the paper marks independently of the fractional scoring above.
                piles = [tuple(map(int, group.split(","))) for group in
                         re.findall(r"\((\d+,\d+,\d+)\)", text)[:3]]
                self.assertEqual(piles, [tuple(row[t] * scale for t in "WCU")
                                         for row, scale in zip(counts, [2, 1, 2])])
                for (_, *shown), copies in zip(results, [1, 4, 2]):
                    marks = [b + q + copies * t for b, q, t in zip(*piles)]
                    self.assertEqual(shown[:3], [f"{n}/{sum(marks)}" for n in marks])
                for fact in ("14 > 9 + 1", "27 > 20 + 1", "16 = 15 + 1", "(20,17,11)",
                             "A B C E F G H I L", "D J M N", "C G H L", "A B E F I", "Q8"):
                    self.assertIn(fact, text)

    def test_source_fields_cannot_shift_or_supply_outside_material(self):
        for row in [["Q1–Q2", "A", "late", "L S"], ["B1–T2", "A B", "late", "L S"],
                    ["T2", "A", "absent", "S"], ["T2", "A", "unclear", "P"],
                    ["Q3", "outside", "late", "L"]]:
            with self.subTest(row=row), self.assertRaises(ValueError):
                expand([row], "en")

    def test_duplicate_conflict_and_weak_bases(self):
        reports = expand(tables(read(MAP))[1], "en")
        original = profiles(reports)
        self.assertEqual(profiles({k: v for k, v in reports.items() if k != "T5"}), original)
        self.assertEqual(original[1][0]["U"], 0)
        self.assertIsNone(scores(original[1], [1, 1, 1], complete=False))
        for keep in [lambda k: k != "T4", lambda k: k[0] != "Q"]:
            _, counts = profiles({k: v for k, v in reports.items() if keep(k)})
            for weight in [1, 4]:
                self.assertIsNone(scores(counts, [1, 1, weight]))
        reports["T5"] = ("D", "W", "S")
        tokens, counts = profiles(reports)
        self.assertEqual(tokens["D"], "U")
        self.assertEqual([v * 24 for v in scores(counts, [1, 1, 1])], [14, 5, 5])
        self.assertEqual([v * 48 for v in scores(counts, [1, 1, 4])], [20, 17, 11])


if __name__ == "__main__":
    unittest.main()
