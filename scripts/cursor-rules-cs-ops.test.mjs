import assert from "node:assert/strict";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import matter from "gray-matter";

const slug = "cursor-rules-cs-ops";
const base = "/artifacts/" + slug;
const dir = new URL("../apps/web/public" + base + "/", import.meta.url);
const files = ["checklist.md", "answer-key.md"];
const read = name => readFileSync(new URL(name, dir), "utf8");
const codes = text => Array.from(text.matchAll(/`([^`\n]+)`/g), m => m[1]);
const records = text => codes(text).filter(s => /^R\d \d\//.test(s));
const trials = text => codes(text).filter(s => /^(STOP|DROP|HOLD|CLEAR)$/.test(s));
const languages = { en: "English", es: "inglés", "pt-BR": "inglês", de: "Englisch", fr: "anglais", ja: "英語" };

test("only attributed, non-executable Markdown with local kit links", () => {
  assert.deepEqual(readdirSync(dir).sort(), [...files].sort());
  for (const name of files) {
    const stat = lstatSync(new URL(name, dir));
    assert.ok(stat.isFile() && !(stat.mode & 0o111));
    const text = read(name);
    assert.ok(text.includes("https://ooligo.com/en/workflows/" + slug + "/"));
    assert.ok(text.includes("https://creativecommons.org/licenses/by-sa/4.0/"));
    assert.doesNotMatch(text, /^---$|^#!|\.cursor|\.mdc|alwaysApply|<\w|!\[|```/im);
    for (const [, path] of text.matchAll(/\]\((?!https:)([^)]+)\)/g)) assert.ok(files.includes(path));
  }
  assert.match(read(files[0]), /- \[ \] /);
});

// Recount the printed observations independently. A missing day is unknown,
// even when the eight unfiltered counts add up to the baseline.
function observations(sheet) {
  return codes(sheet).filter(s => /^\d{2} \d+$/.test(s)).map(s => s.split(" ").map(Number));
}

function review(rows) {
  const days = new Map();
  for (const [day, value] of rows) {
    if (day < 8 || day >= 15) continue;
    if (!Number.isInteger(value) || value < 0 || (days.has(day) && days.get(day) !== value)) return "STOP";
    days.set(day, value);
  }
  const total = [...days.values()].reduce((sum, n) => sum + n, 0);
  const decision = days.size < 7 ? "HOLD" : (70 - total) * 100 >= 70 * 20 ? "DROP" : "CLEAR";
  return [days.size + "/7", total, decision].join(" ");
}

test("recount the incomplete sample and both full replacements before reading the key", () => {
  const sheet = read(files[0]);
  const rows = observations(sheet);
  assert.equal(rows.length, 8);
  assert.equal(rows.reduce((sum, [, count]) => sum + count, 0), 70);
  assert.deepEqual(rows.filter(([day]) => day === 10), [[10, 10], [10, 10]]);
  assert.ok(codes(sheet).includes("R2 +14=8"));
  assert.ok(codes(sheet).includes("R3 14=9"));
  const rounds = [rows, [...rows, [14, 8]], [...rows, [14, 9]]];
  const expected = rounds.map((r, i) => "R" + (i + 1) + " " + review(r));
  assert.deepEqual(expected, ["R1 6/7 48 HOLD", "R2 7/7 56 DROP", "R3 7/7 57 CLEAR"]);
  const key = read(files[1]);
  assert.deepEqual(records(sheet), []);
  assert.deepEqual(records(key), expected);
  assert.deepEqual(trials(key), ["DROP", "STOP", "STOP", "STOP", "STOP"]);
  assert.match(key, /Only R3 is current\.\s+Replaying R2 changes neither the history nor the current decision\./);
  for (const r of rounds) {
    assert.equal(review([...r].reverse()), review(r));
    assert.equal(review([...r, ...r]), review(r));
    assert.equal(review([...r, [7, 99], [15, 99]]), review(r));
    assert.equal(review([...r, [10, 9]]), "STOP");
  }
  assert.equal(review([...rows, [14, 0]]), "7/7 48 DROP");
  for (const invalid of [null, "", -1, 0.5]) assert.equal(review([...rows, [14, invalid]]), "STOP");
  assert.equal(review([...rounds[1], [14, 9]]), "STOP");
});

for (const [locale, english] of Object.entries(languages)) {
  test(locale + " has the full paper exercise, closed key, variations and direct downloads", () => {
    const path = new URL(`../content/workflows/${locale}/${slug}.mdx`, import.meta.url);
    const { data, content } = matter(readFileSync(path, "utf8"));
    assert.equal(data.slug, slug);
    assert.equal(data.canonical_slug, slug);
    assert.equal(data.locale, locale);
    assert.deepEqual(data.verticals, ["customer-success"]);
    assert.equal(data.artifact_type, "sop");
    assert.deepEqual(data.tools_used, ["cursor"]);
    assert.equal(data.human_tested, false);
    assert.equal(data.time_to_setup, undefined);
    assert.ok(data.title.includes("Cursor") && data.description);
    assert.doesNotMatch(content, /\.cursor|\.mdc|alwaysApply|Claude|Gainsight|HubSpot|tokens?|\bSDK\b/i);
    assert.deepEqual(content.match(/https:\/\/[^)\s]+/g), ["https://cursor.com/docs/context/rules"]);
    assert.ok(content.includes(`(/${locale}/workflows/cs-health-score-builder-skill/)`));
    const [exercise, answers, rest] = content.split(/<\/?details>/);
    assert.match(answers, /<summary>[^<]+<\/summary>/);
    assert.deepEqual(observations(exercise), observations(read(files[0])));
    for (const clue of ["2026-06-30", "2026-06-29", "B1", "R2 +14=8", "R3 14=9"]) {
      assert.ok(codes(exercise).includes(clue) && codes(read(files[0])).includes(clue), clue);
    }
    assert.deepEqual(trials(exercise), ["STOP", "HOLD", "DROP", "CLEAR"]);
    assert.deepEqual(codes(answers).filter(s => s.startsWith("2026-")), ["2026-06-30"]);
    assert.match(exercise, /20\s*%/);
    assert.deepEqual(records(exercise), []);
    assert.deepEqual(records(answers), records(read(files[1])));
    assert.deepEqual(trials(rest), trials(read(files[1])));
    assert.deepEqual(Array.from(content.matchAll(/<a href="([^"]+)" download="([^"]+)" hreflang="en">([^<]+)<\/a>/g),
      m => [m[1], m[2], m[3].includes(english)]), files.map(f => [base + "/" + f, f, true]));
  });
}
