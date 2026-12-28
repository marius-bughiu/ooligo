"""Recompute the published paper examples. Run with python3 scripts/test_upsell_signal_detector.py."""

import re
import shutil
import subprocess
import tempfile
import unittest
from datetime import date, timedelta
from fractions import Fraction
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SLUG = "upsell-signal-detector-skill"
KIT = ROOT / "apps/web/public/artifacts" / SLUG
SKILL, RULES, EVENTS, SAMPLE = FILES = [
    "SKILL.md", "references/1-signal-thresholds.md",
    "references/2-usage-event-map.md", "references/3-sample-output.md",
]
LANGUAGES = {
    "en": "English", "de": "Englisch", "fr": "anglais",
    "es": "inglés", "pt-BR": "inglês", "ja": "英語",
}


def read(path):
    return path.read_text(encoding="utf-8")


def tables(text):
    for block in text.split("\n\n"):
        if block.startswith("| "):
            yield [[v.strip() for v in row.strip("|").split("|")] for row in block.splitlines()[2:]]


def check(days=3, seats="18/20", calls="1/2", age=120, coverage=28, lag=7,
          tier="Base", health="green", block="clear", streak=14):
    """Independent answer key in half-points. 'streak' counts trailing days at the listed ratio."""
    if health == "red" or block == "freeze":
        return "veto", None
    if age == "?":
        return "hold", None
    if age < 60:
        return "onboarding", None
    if lag == "?" or lag > 7 or health != "green" or block != "clear" or tier == "?":
        return "hold", None
    if tier == "Pro":
        return "no-room", None
    if coverage != 28 or "?" in (days, seats, calls, streak):
        return "hold", None
    active, paid = map(int, seats.split("/"))
    requests, total = map(int, calls.split("/"))
    if not (0 <= active <= paid and paid > 0 and 0 <= requests <= total and total >= 2 and 0 <= days <= 28):
        return "hold", None
    # The shorter streak in the published variations starts after one day at 17/20.
    daily = [Fraction(17, 20)] * (14 - streak) + [Fraction(active, paid)] * streak
    u = 40 * ((days > 0) + (days >= 4))
    s = 70 if min(daily) >= Fraction(9, 10) else 0
    r = 25 * min(requests, 2)
    result = "review" if u + s + r >= 130 else "below"
    return result if r else "uncorroborated", (u, s, r)


class UpsellTest(unittest.TestCase):
    def test_plain_files_and_provenance(self):
        self.assertCountEqual([p.relative_to(KIT).as_posix() for p in KIT.rglob("*")],
                              ["references", *FILES])
        entry = read(KIT / SKILL)
        self.assertRegex(entry, rf"^---\nname: {SLUG}\ndescription: [^\n]+\n---\n")
        self.assertCountEqual(re.findall(r"\]\((references/[^)]+)\)", entry), FILES[1:])
        for name in FILES:
            file = KIT / name
            self.assertFalse(file.is_symlink() or file.stat().st_mode & 0o111)
            text = read(file)
            self.assertEqual(re.findall(r"https?://[^)\s]+", text), [
                f"https://ooligo.com/en/workflows/{SLUG}/", "https://creativecommons.org/licenses/by-sa/4.0/"])
            self.assertIn("`STOP`", text)
            self.assertNotRegex(text, r"(?i)<script|!\[|\$\(|rank_book|api_key|sonnet|pendo|gong\b")
            for link in re.findall(r"\]\((?!https://)([^)]+)\)", text):
                self.assertIn((Path(name).parent / link).as_posix(), FILES)

    def test_archive_matches_individual_files(self):
        # Exercise the site's ZIP writer without touching the public directory.
        with tempfile.TemporaryDirectory() as tmp:
            shutil.copytree(KIT, Path(tmp) / SLUG)
            subprocess.run([
                "node", "--input-type=module", "-e",
                "import {generateAllZips} from './apps/web/scripts/generate-artifact-zips.mjs';"
                "generateAllZips(process.argv[1]);", tmp,
            ], cwd=ROOT, check=True)
            with ZipFile(Path(tmp) / f"{SLUG}.zip") as archive:
                self.assertCountEqual(archive.namelist(), FILES)
                for name in FILES:
                    self.assertEqual(archive.read(name), (KIT / name).read_bytes())

    def test_downloads_and_locale_paths(self):
        for locale, language in LANGUAGES.items():
            with self.subTest(locale=locale):
                text = read(ROOT / f"content/workflows/{locale}/{SLUG}.mdx")
                _, meta, body = text.split("---\n", 2)
                for field in [f"slug: {SLUG}", f"canonical_slug: {SLUG}", f"locale: {locale}",
                              "artifact_type: claude-skill", "tools_used: [claude]", "human_tested: false"]:
                    self.assertIn(field, meta.splitlines())
                self.assertRegex(meta, r"(?m)^description: .+")
                self.assertIn("(40 × U + 35 × S + 25 × R) / 100", body)
                self.assertIn("20 + 35 + 0 = 55", body)
                self.assertNotRegex(text, r"(?i)rank_book|api_key|sonnet|pendo|\bgong\b|time_to_setup")
                links = re.findall(r'<a href="([^"]+)" download="([^"]+)" hreflang="en">([^<]+)</a>', body)
                self.assertEqual([(url, name) for url, name, _ in links],
                                 [(f"/artifacts/{SLUG}/{f}", Path(f).name) for f in FILES])
                self.assertTrue(all(language in label for _, _, label in links))
                for token in ["STOP", *FILES]:
                    self.assertIn(f"`{token}`", body)
                self.assertCountEqual(re.findall(r"\]\((/[^)]+)\)", body), [
                    f"/{locale}/{path}/" for path in ("tools/claude", "learn/feature-adoption-rate",
                        "workflows/cs-health-score-builder-skill", "workflows/qbr-deck-builder-skill")])

    def test_published_variations(self):
        cases = list(tables(read(KIT / RULES)))[-1]
        changes_seen = {case[0] for case in cases}
        self.assertEqual(len(changes_seen), len(cases))
        self.assertTrue({"age=59", "age=60", "age=?", "lag=7", "lag=8", "days=?", "coverage=27",
                         "seats=899/1000", "seats=18/20", "streak=13, seats=20/20", "streak=14",
                         "streak=?", "calls=0/0", "calls=1/1", "calls=0/2", "block=?",
                         "health=red, calls=2/2", "tier=Pro, days=0"} <= changes_seen)
        for changes, verdict, score in cases:
            with self.subTest(changes=changes):
                values = {}
                for change in changes.split(", "):
                    k, v = change.split("=")
                    values[k] = int(v) if v.isdigit() else v
                result, points = check(**values)
                self.assertEqual(verdict, result)
                self.assertEqual(None if score == "—" else Fraction(score),
                                 None if points is None else Fraction(sum(points), 2))

    def test_sample_and_each_local_answer_key(self):
        inputs, _ = tables(read(KIT / SAMPLE))
        self.assertCountEqual([r[0] for r in inputs], list("ABCDEFGH"))
        for locale in [*LANGUAGES, "sample"]:
            with self.subTest(locale=locale):
                path = KIT / SAMPLE if locale == "sample" else ROOT / f"content/workflows/{locale}/{SLUG}.mdx"
                body = re.sub(r"(?<=\d),(?=\d)", ".", read(path))
                rows, ranking = tables(body)
                self.assertEqual(rows, inputs)
                self.assertIn("U/S/R", body)
                self.assertIn("120", body)
                cutoff = date(2026, 3, 31)
                for lag in (0, 7, 13, 27, 89):
                    self.assertIn((cutoff - timedelta(days=lag)).isoformat(), body)
                expected = []
                unranked = {}
                for code, days, seats, calls in rows:
                    result, parts = check(int(days), seats, calls, tier="Pro" if code == "D" else "Base",
                                          block="freeze" if code == "G" else "clear")
                    if result == "review":
                        expected.append((sum(parts), code, parts))
                    else:
                        unranked[code] = result
                self.assertEqual(unranked, dict(A="uncorroborated", D="no-room", F="below", G="veto", H="hold"))
                expected.sort(key=lambda r: (-r[0], r[1]))
                self.assertEqual([r[0] for r in ranking], [r[1] for r in expected])
                self.assertEqual([r[0] for r in ranking], ["C", "B", "E"])
                for (points, _, parts), (_, signals, arithmetic, total) in zip(expected, ranking):
                    self.assertEqual([int(v) for v in signals.split("/")],
                                     [p * 100 // cap for p, cap in zip(parts, (80, 70, 50))])
                    self.assertEqual([Fraction(v) * 2 for v in arithmetic.split(" + ")], list(parts))
                    self.assertEqual(Fraction(total) * 2, points)
                self.assertEqual(re.findall(r"^- `([A-Z]) · ([a-z-]+)`", body, re.M), sorted(unranked.items()))
                self.assertEqual(re.findall(r"^\*\*([A-Z]) · ", body, re.M), ["C", "B", "E"])
                for value in ["40 + 35 + 0 = 75", "0 + 35 + 25 = 60", "20 + 0 + 12.5 = 32.5"]:
                    self.assertIn(value, body)


if __name__ == "__main__":
    unittest.main()
