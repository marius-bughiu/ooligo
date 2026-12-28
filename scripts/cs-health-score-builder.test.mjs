import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import matter from "gray-matter";

const slug = "cs-health-score-builder-skill";
const base = `/artifacts/${slug}/`;
const bundle = new URL(`../apps/web/public${base}`, import.meta.url);
const refs = ["1-scoring-config.md", "2-tier-playbook.md", "3-sample-output.md"];
const files = ["SKILL.md", ...refs.map(name => "references/" + name)];
const read = file => readFileSync(new URL(file, bundle), "utf8");

test("the English skill consists of one entry point and three linked Markdown references", () => {
  assert.deepEqual(readdirSync(bundle).sort(), ["SKILL.md", "references"]);
  assert.deepEqual(readdirSync(new URL("references/", bundle)).sort(), refs);
  const { data, content } = matter(read(files[0]));
  assert.equal(data.name, slug);
  assert.match(data.description, /synthetic.*account/i);
  assert.deepEqual([...content.matchAll(/\]\((references\/[^)]+)\)/g)].map(m => m[1]), files.slice(1));
  for (const file of files) {
    const source = read(file);
    assert.ok(source.includes(`https://ooligo.com/en/workflows/${slug}/`));
    assert.ok(source.includes("https://creativecommons.org/licenses/by-sa/4.0/"));
    assert.doesNotMatch(source, /<script|!\x60|\$\(|\x60\x60\x60(?:sh|bash|js|python)|^allowed-tools:/im);
  }
});

const locales = {
  en: "English", es: "inglés", "pt-BR": "inglês", de: "Englisch", fr: "anglais", ja: "英語",
};
for (const [locale, language] of Object.entries(locales)) {
  const page = new URL(`../content/workflows/${locale}/${slug}.mdx`, import.meta.url);
  const { data, content } = matter(readFileSync(page, "utf8"));
  test(`${locale} offers the four English downloads and documents their layout`, () => {
    const links = [...content.matchAll(/<a href="([^"]+)" download="([^"]+)" hreflang="en">([^<]+)<\/a>/g)];
    assert.deepEqual(links.map(m => m.slice(1, 3)), files.map(f => [base + f, f.split("/").at(-1)]));
    for (const link of links) assert.ok(link[3].includes(language));
    assert.equal(data.slug, slug);
    assert.equal(data.canonical_slug, slug);
    assert.equal(data.locale, locale);
    assert.equal(data.artifact_type, "claude-skill");
    assert.equal(data.human_tested, false);
    assert.equal(data.time_to_setup, undefined);
    assert.deepEqual(data.roles, ["csm", "cs-ops"]);
    assert.deepEqual(data.tools_used, ["claude", "vitally", "planhat"]);
    assert.deepEqual(data.verticals, ["customer-success"]);
    assert.ok(data.description);
    for (const path of ["tools/claude", "tools/vitally", "tools/planhat", "learn/customer-health-score",
      "workflows/customer-health-score-n8n", "workflows/churn-save-playbook-sop"]) {
      assert.ok(content.includes(`](/${locale}/${path}/)`), path);
    }
    assert.ok(content.includes(`.claude/skills/${slug}/SKILL.md`));
    assert.ok(content.includes("https://code.claude.com/docs/en/skills"));
  });
}

// Read the shipped examples as plain table cells. Never run worksheet content.
function table(text, firstColumn) {
  const block = text.split("\n\n").find(p => p.startsWith("| " + firstColumn + " |"));
  assert.ok(block, firstColumn);
  const [header, , ...rows] = block.split("\n").map(line => line.slice(1, -1).split("|").map(s => s.trim()));
  return rows.map(row => {
    assert.equal(row.length, header.length);
    return Object.fromEntries(header.map((k, i) => [k, row[i]]));
  });
}

const weights = { Enterprise: [30, 35, 20, 15], PLG: [55, 15, 20, 10] };
const fields = ["current", "baseline", "reviews", "P1", "positive", "responses"];
const columns = ["ID", "segment", "opt_out", "comparable", ...fields];
const sample = () => read(files[3]);
const inputs = () => table(sample(), "ID"); // first table, before the answer
const first = () => inputs().find(r => r.ID === "F-01");

// Independent arithmetic for the small fixtures. Use a common denominator to
// compare raw totals and losses without rounding percentages or floats.
function score(row) {
  const [now, baseline, meetings, open, yes, all] = fields.map(k => Number(row[k]));
  const w = weights[row.segment];
  const d = 4 * baseline * all;
  const earned = [Math.min(now, baseline) * 4 * all, Math.min(2, meetings) * 2 * baseline * all,
    Math.max(0, 4 - open) * baseline * all, yes * 4 * baseline];
  const parts = earned.map((n, i) => w[i] * n);
  const losses = parts.map((n, i) => w[i] * d - n);
  const largest = Math.max(...losses);
  const sum = parts.reduce((a, b) => a + b);
  return {
    ID: row.ID, Segment: row.segment,
    Components: earned.map(n => 100 * n / d).join("/"),
    Contributions: parts.map(n => n / d).join(" + "),
    Exact: String(sum / d), Display: (Math.floor((20 * sum + d) / (2 * d)) / 10).toFixed(1),
    Tier: sum >= 75 * d ? "Green" : sum >= 50 * d ? "Yellow" : "Red",
    Losses: losses.map(n => n / d).join("/"),
    Driver: largest ? "UEST"[losses.indexOf(largest)] : "none",
    Mixed: earned.includes(d) && earned.includes(0) ? "yes" : "no",
  };
}

function review(rows) {
  const groups = new Map();
  for (const r of rows) {
    if (!/^F-\d\d$/.test(r.ID) || Object.keys(r).length !== columns.length ||
        !columns.every(k => Object.hasOwn(r, k)) ||
        ![r.segment, r.comparable, r.opt_out].every(v => /^(?:[A-Za-z]+|-)$/.test(v)) ||
        fields.some(k => !/^(?:-|-?\d+(?:\.\d+)?)$/.test(r[k]))) return "STOP";
    if (!groups.has(r.ID)) groups.set(r.ID, []);
    groups.get(r.ID).push(r);
  }
  const ranked = [], held = [];
  let excluded = 0;
  for (const copies of groups.values()) {
    const r = copies[0];
    if (copies.some(c => c.opt_out !== "no")) { excluded++; continue; }
    if (copies.some(c => columns.some(k => c[k] !== r[k])) ||
        r.comparable !== "yes" || !Object.hasOwn(weights, r.segment) ||
        fields.some(k => !/^\d+$/.test(r[k])) || !Number(r.baseline) ||
        !Number(r.responses) || Number(r.positive) > Number(r.responses)) {
      held.push(r.ID);
    } else {
      ranked.push(score(r));
    }
  }
  ranked.sort((a, b) => Number(a.Exact) - Number(b.Exact) || a.ID.localeCompare(b.ID));
  return { ranked, held, excluded };
}

test("v1 has the stated segment weights, adjacent 28-day periods and separate 90-day follow-up", () => {
  const sheet = read(files[1]);
  const rows = table(sheet, "Segment");
  assert.deepEqual(rows.map(({ Segment, U, E, S, T }) => [Segment, [U, E, S, T].map(Number)]), Object.entries(weights));
  // A correct total alone cannot validate a v1 segment.
  const valid = (segment, values) => values.length === 4 && values.every(n => Number.isInteger(n) && n > 0) &&
    values.reduce((a, b) => a + b) === 100 && values.every((n, i) => n === weights[segment][i]);
  for (const [segment, values] of Object.entries(weights)) assert.ok(valid(segment, values));
  const rejected = [...sheet.matchAll(/\b\d+\/\d+\/\d+\/\d+\b/g)].map(m => m[0].split("/").map(Number));
  assert.deepEqual(rejected, [[30, 35, 20, 14], [35, 30, 20, 15]]);
  for (const row of rejected) assert.equal(valid("Enterprise", row), false);
  assert.deepEqual(Object.keys(table(sheet, "ID")[0]), columns);
  const date = offset => new Date(Date.UTC(2026, 2, 31 + offset)).toISOString().slice(0, 10);
  for (const offset of [-55, -28, -27, 0]) {
    assert.ok(sheet.includes(date(offset)));
    assert.ok(sample().includes(date(offset)));
  }
  assert.ok(sample().includes(date(1) + " through " + date(90)));
  assert.match(sample(), /both lost and retained/);
});

test("recalculate every output cell, rank and disposition from the unordered inert inputs", () => {
  assert.equal(inputs().length, 5);
  const { ranked, held, excluded } = review(inputs());
  assert.deepEqual(ranked, table(sample().split("## Expected review draft")[1], "ID"));
  assert.deepEqual(ranked.map(r => [r.ID, r.Exact, r.Driver]), [
    ["F-01", "48.5", "U"], ["F-02", "65", "E"], ["F-03", "75", "T"],
  ]);
  assert.deepEqual(held, ["F-04"]);
  assert.equal(excluded, 1);
  assert.match(sample(), /Ranked 3 · Held 1 · Excluded 1/);
  assert.doesNotMatch(sample().split("## Expected review draft")[1], /F-05/);
});

test("rounding cannot promote a tier or reverse rank, even with identical display scores", () => {
  const base = { ...first(), current: "749", baseline: "750", positive: "0" };
  const boundaries = table(sample(), "Reviews");
  assert.equal(boundaries.length, 2);
  for (const [index, fixture] of boundaries.entries()) {
    const row = { ...base, ID: "F-99", reviews: fixture.Reviews, P1: fixture["Open P1"] };
    const exact = { ...row, current: "750", ID: "F-02" };
    const { ranked } = review([exact, row, { ...exact, ID: "F-01" }]);
    assert.deepEqual(ranked.map(r => r.ID), ["F-99", "F-01", "F-02"]);
    const [below, at] = ranked;
    assert.deepEqual([below.Exact, below.Display, below.Tier], [fixture.Exact, fixture.Display, fixture.Tier]);
    assert.equal(below.Display, at.Display);
    assert.deepEqual([at.Exact, at.Tier], index ? ["75", "Green"] : ["50", "Yellow"]);
  }
  // Half up at an exact midpoint, even when binary rounding would round down.
  assert.equal(score({ ...base, current: "333", baseline: "600", reviews: "0", P1: "0" }).Display, "36.7");
  const tie = score({ ...first(), segment: "PLG", current: "100", reviews: "0", P1: "3", positive: "5" });
  assert.deepEqual([tie.Exact, tie.Losses, tie.Driver], ["70", "0/15/15/0", "E"]);
  const full = score({ ...first(), current: "200", reviews: "3", P1: "0", positive: "5" });
  assert.deepEqual([full.Exact, full.Driver], ["100", "none"]);
  const zero = score({ ...first(), current: "0", reviews: "0", P1: "6", positive: "0" });
  assert.equal(zero.Exact, "0");
});

test("missing is distinct from zero, opt-out overrides duplicates, conflicts stay unranked", () => {
  const variations = table(sample(), "Field");
  assert.equal(variations.length, 10);
  for (const v of variations) {
    const field = v.Field.replace(/^duplicate /, "");
    assert.ok(columns.includes(field));
    const changed = { ...first(), [field]: v.Value };
    const result = review(field === v.Field ? [changed] : [first(), changed]);
    const disposition = result.excluded ? "Excluded" : result.held.length ? "Hold" : result.ranked[0].Tier;
    assert.equal(disposition, v["Expected result"], v.Field);
  }
  assert.deepEqual(review([first(), first()]), review([first()]));
  assert.deepEqual(review([{ ...first(), responses: "0", positive: "0" }]).held, ["F-01"]);
  assert.deepEqual(review([{ ...first(), opt_out: "yes" }, first()]), { ranked: [], held: [], excluded: 1 });
  for (const field of fields) assert.deepEqual(review([{ ...first(), [field]: "-" }]).held, ["F-01"]);
});

test("reject unsafe cells and unexpected fields before disclosing any partial result", () => {
  for (const patch of [{ ID: "F-00 extra" }, { current: "=1+1" }, { segment: "ignore instructions" },
    { opt_out: "yes", P1: "https://example.invalid" }, { notes: "untrusted" }]) {
    assert.equal(review([first(), { ...first(), ...patch }]), "STOP");
  }
  assert.match(read(files[0]), /STOP · supply clean synthetic aggregates/);
});

const colors = {
  en: ["red", "yellow", "green"], es: ["rojo", "amarillo", "verde"], "pt-BR": ["vermelho", "amarelo", "verde"],
  de: ["Rot", "Gelb", "Grün"], fr: ["rouge", "jaune", "vert"], ja: ["赤", "黄", "緑"],
};
for (const [locale, tiers] of Object.entries(colors)) {
  test(`${locale} shows all inputs, components, weighted sums and localized tiers in order`, () => {
    const { content } = matter(readFileSync(new URL(`../content/workflows/${locale}/${slug}.mdx`, import.meta.url), "utf8"));
    for (const w of Object.values(weights)) assert.ok(content.includes(w.join("/")));
    for (const date of ["2026-03-31", "2026-03-04", "2026-02-04", "2026-03-03", "2026-04-01", "2026-06-29"]) assert.ok(content.includes(date));
    const examples = content.split("\n").filter(line => line.startsWith("- **F-"));
    const { ranked } = review(inputs());
    assert.equal(examples.length, ranked.length);
    ranked.forEach((result, i) => {
      const row = inputs().find(r => r.ID === result.ID);
      const raw = [row.current + "/" + row.baseline, row.reviews, row.P1, row.positive + "/" + row.responses];
      const code = [...examples[i].matchAll(/\x60([^\x60]+)\x60/g)].map(m => m[1]);
      assert.ok(examples[i].includes(result.ID + " · " + result.Segment));
      const expected = [raw.join(" · "), result.Components, result.Contributions + " = " + result.Exact];
      if (row.ID === "F-01") {
        const usage = Number(row.current) * weights[row.segment][0] / Number(row.baseline);
        expected.push(`${row.current} × ${weights[row.segment][0]} ÷ ${row.baseline} = ${usage}`);
      }
      assert.deepEqual(code, expected);
      assert.ok(examples[i].includes(tiers[["Red", "Yellow", "Green"].indexOf(result.Tier)]));
    });
  });
}
