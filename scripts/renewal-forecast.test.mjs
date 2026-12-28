import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import matter from "gray-matter";

const slug = "renewal-forecast-skill";
const file = "renewal-prompts.md";
const href = `/artifacts/${slug}/${file}`;
const bundle = new URL(`../apps/web/public/artifacts/${slug}/`, import.meta.url);
const language = { en: "English", es: "inglés", "pt-BR": "inglês", de: "Englisch", fr: "anglais", ja: "英語" };
const sample = [
  "K-17,2027-04-06,90000,100,95,12,0",
  "K-42,2027-04-18,30000,80,56,45,0",
  "K-08,2027-04-12,60000,50,50,20,1",
];
const locales = {
  en: [/fictional/i, /at least 45 days/i, ["Red", "Amber", "Green"]],
  es: [/ficticias/i, /al menos 45 días/i, ["Rojo", "Ámbar", "Verde"]],
  "pt-BR": [/fictícias/i, /pelo menos 45 dias/i, ["Vermelho", "Amarelo", "Verde"]],
  de: [/fiktiven/i, /mindestens 45 Tage/i, ["Rot", "Gelb", "Grün"]],
  fr: [/fictifs/i, /au moins 45 jours/i, ["Rouge", "Orange", "Vert"]],
  ja: [/架空/, /45 日以上/, ["赤", "黄", "緑"]],
};

for (const [locale, [fictional, contactRule, bands]] of Object.entries(locales)) {
  test(`${locale} renewal forecast is a self-contained, checkable prompt`, () => {
    const path = new URL(`../content/workflows/${locale}/${slug}.mdx`, import.meta.url);
    const { data, content } = matter(readFileSync(path, "utf8"));
    assert.equal(data.locale, locale);
    assert.equal(data.slug, slug);
    assert.equal(data.canonical_slug, slug);
    const obsolete = /SKILL\.md|\.claude\/|references\/|forecast_renewals|CHURNZERO_\w+_KEY|SUPPORT_SOURCE|\.zip\b/i;
    assert.doesNotMatch(content, obsolete);
    const link = content.match(/<a href="(\/artifacts\/[^"]+)" download="([^"]+)" hreflang="en">([^<]+)<\/a>/);
    assert.ok(link, "missing direct English download");
    assert.deepEqual(link.slice(1, 3), [href, file]);
    assert.ok(link[3].includes(language[locale]), link[3]);
    assert.doesNotMatch(content.replace(link[0], ""), /\/artifacts\//i);
    // The adaptation notes use the same dated examples in every language.
    assert.match(content, /^.*K-08.*2027-05-02.*121.*$/m);
    assert.match(content, /^- .*2026-12-25.*7 .*2027-01-01.*$/m);
    assert.equal(data.last_updated, "2026-12-28");
    assert.equal(data.artifact_type, "prompt");
    assert.equal(data.download_url, undefined);
    assert.equal(data.human_tested, false);
    for (const related of ["cs-renewal-playbook-skill", "churn-risk-summarizer-claude"]) {
      assert.ok(content.includes(`](/${locale}/workflows/${related}/)`), related);
    }

    // The entire exercise, including the input and rules, must copy as one quote.
    const [prompt] = content.match(/(?:^>.*\n)+/gm) ?? [];
    assert.ok(prompt, "missing prompt");
    assert.ok(link.index < content.indexOf(prompt), "offer reuse before the exercise");
    assert.match(prompt, fictional);
    assert.match(prompt, contactRule);
    assert.match(prompt, /30\s*%/);
    for (const band of bands) assert.ok(prompt.includes(band), band);

    // Recompute the review order directly from the three fictional rows.
    const row = /^> (K-\d+) · (\d{4}-\d\d-\d\d) · (\d+) · (\d+)\s→\s(\d+) · (\d+) · (\d+)$/gm;
    const rows = [...prompt.matchAll(row)];
    assert.deepEqual(rows.map(m => m.slice(1).join(",")), sample);
    const accounts = rows.map(([, id, date, arr, before, now, days, tickets]) => {
      const drop = 100 * (before - now) / before;
      return { id, date, arr: Number(arr), drop, days: Number(days), tickets: Number(tickets) };
    });
    const rank = (accounts) => accounts.map(({ id, date, arr, drop, days, tickets }) => {
      const score = [drop >= 30, days >= 45, tickets >= 1].filter(Boolean).length;
      const band = bands[score >= 2 ? 0 : score === 1 ? 1 : 2];
      return { id, date, arr, drop, score, band };
    }).sort((a, b) => bands.indexOf(a.band) - bands.indexOf(b.band)
      || b.arr - a.arr || a.date.localeCompare(b.date));
    const ranked = rank(accounts);
    assert.deepEqual(ranked.map(row => row.band), bands);

    const result = content.slice(content.indexOf(prompt) + prompt.length);
    const answers = [...result.matchAll(/^(\d+)\. \*\*(K-\d+) · (\d+)\s*% · (\d)\/3 · (.+?)\*\*/gm)];
    assert.deepEqual(answers.map(match => match.slice(1)), ranked.map(({ id, drop, score, band }, i) =>
      [String(i + 1), id, String(drop), String(score), band]));

    // At 44 days K-42 loses the contact point, so K-08 wins the ARR tie-break.
    const at44 = accounts.map(a => a.id === "K-42" ? { ...a, days: 44 } : a);
    const tied = rank(at44);
    assert.deepEqual(tied.map(a => [a.id, a.score]), [["K-08", 1], ["K-42", 1], ["K-17", 0]]);
    assert.match(result, /^K-42 .*44.*K-08/m);

    // At equal ARR the earlier renewal wins even if it appeared later in the input.
    const equal = at44.map(a => a.id === "K-42" ? { ...a, arr: 60000 } : a);
    assert.deepEqual(rank(equal).map(a => a.id), ["K-08", "K-42", "K-17"]);
    const earlier = equal.map(a => a.id === "K-42" ? { ...a, date: "2027-04-10" } : a);
    assert.equal(rank(earlier)[0].id, "K-42");
  });
}

function readPrompts() {
  const pack = readFileSync(new URL(file, bundle), "utf8");
  return [...pack.matchAll(/^```text\n([\s\S]*?)^```$/gm)].map(m => m[1]);
}

test("the download contains four independent renewal prompts in one English Markdown file", () => {
  assert.deepEqual(readdirSync(bundle), [file]);
  const pack = readFileSync(new URL(file, bundle), "utf8");
  assert.match(pack, /ooligo\.com\/en\/workflows\/renewal-forecast-skill\//);
  assert.match(pack, /CC BY-SA 4\.0/);
  const blocks = readPrompts();
  assert.equal(blocks.length, 4);
  for (const prompt of blocks) {
    for (const section of ["Role", "Context", "Input", "Task", "Avoid", "Output"]) {
      assert.match(prompt, new RegExp(`^${section}$`, "m"));
    }
    assert.match(prompt, /2027-01-01/);
    assert.match(prompt, /more than\s+7 days old/);
    assert.match(prompt, /blank or \?/);
    assert.match(prompt, /previous = 0|zero previous average/);
    assert.match(prompt, /inert/i);
    assert.match(prompt, /No tools, .*raw customer notes/);
    assert.match(prompt, /never send/i);
    assert.doesNotMatch(prompt, /https?:|SKILL\.md|CHURNZERO_|forecast_renewals/);
  }
  const [portfolio, evidence, meeting, audit] = blocks;
  for (const block of [portfolio, evidence, meeting]) {
    assert.match(block, /\(previous - latest\) \/ previous \* 100/);
    assert.match(block, /drop >= 30%, gap >= 45 days\s+and critical >= 1/);
  }
  for (const block of [portfolio, meeting]) {
    assert.deepEqual(block.match(/^K-.*$/gm), sample);
    assert.match(block, /Red \(2 or 3\), Amber \(1\), Green \(0\), then highest ARR, then earliest renewal/);
  }
  assert.match(meeting, /5 minutes\s+each and 2 minutes/);
  assert.match(audit, /conflict/i);
});

const daysBetween = (start, end) => (Date.parse(end) - Date.parse(start)) / 86400000;

test("dated evidence independently reproduces K-42's row", () => {
  const [, evidence] = readPrompts();
  assert.deepEqual(evidence.match(/^K-.*$/gm), [sample[1]]);
  const windows = [...evidence.matchAll(/^U\d completed runs · (\S+) through (\S+) · (\d+) events$/gm)];
  assert.equal(windows.length, 2);
  assert.equal(daysBetween(windows[0][2], windows[1][1]), 1);
  assert.equal(windows[1][2], "2027-01-01");
  assert.deepEqual(windows.map(([, start, end, total]) => {
    const days = daysBetween(start, end) + 1;
    return [days, Number(total) / days];
  }), [[90, 80], [28, 56]]);
  const contact = evidence.match(/last confirmed contact (\S+)/)[1];
  assert.equal(daysBetween(contact, "2027-01-01"), 45);
  assert.match(evidence, /renewal 2027-04-18 · ARR USD 30000 · opt-out open/);
  assert.match(evidence, /0 open critical tickets/);
});

test("each block flags incidents before applying the same ordered scope and activity checks", () => {
  const blocks = readPrompts();
  for (const prompt of blocks.slice(0, 3)) {
    assert.match(prompt, /contract checked 2027-01-01/i);
    assert.match(prompt, /activity through 2027-01-01/i);
  }
  const rules = blocks.map(prompt => prompt.split("\nTask\n")[1]
    .split("4. Ready once per ID.")[0].replace(/\s+/g, " "));
  assert.equal(new Set(rules).size, 1, "each copy must apply the same checks");
  const [rule] = rules;
  assert.deepEqual(rule.match(/\d\. (?:Hold|Exclude)/g), ["1. Hold", "2. Exclude", "3. Hold"]);
  assert.match(rule, /^Flag any reported critical incident for immediate human review, even on Hold or Exclude/);
  assert.match(rule, /positive ticket count from any source.*all sources by ID.*first match only/);
  assert.match(rule, /1\. Hold.*distinct source IDs.*contract check.*missing, invalid, in the future or more than 7 days old/);
  assert.match(rule, /missing, invalid or conflicting renewal dates or opt-out status/);
  assert.match(rule, /2\. Exclude.*closed.*outside 90 to 120 days inclusive.*missing or conflicting scoring data/);
  assert.match(rule, /3\. Hold.*activity cutoff.*missing, invalid, earlier or later than the review date/);
  assert.match(rule, /usage, sponsor gap and open tickets through the close of that day from every applicable source/);
  for (const block of blocks) assert.match(block, /4\. Ready once per ID\./);
});

function auditRows() {
  const audit = readPrompts()[3];
  assert.match(audit, /contract checked .*activity through \(usage,\s+sponsor gap and open tickets\)/);
  assert.match(audit, /Compare every copy[\s\S]*Count matching\s+copies once/);
  return audit.match(/^K-.*$/gm).map(line => {
    const fields = line.split(",");
    assert.equal(fields.length, 12, "separate contract and activity dates");
    const [id, renewal, arr, previous, latest, gap, critical, source, optOut, checked, through, comparable] = fields;
    return { id, renewal, arr, previous, latest, gap, critical, source, optOut, checked, through, comparable };
  });
}

test("all audit activity is current, including the zero gap and the incident on the stale contract", () => {
  const rows = auditRows();
  const forId = id => rows.filter(row => row.id === id);
  assert.equal(rows.length, 6);
  assert.equal(new Set(rows.map(r => r.id)).size, 5);
  for (const row of rows) {
    assert.equal(row.through, "2027-01-01");
    assert.equal(row.optOut, "open");
    const due = daysBetween(row.through, row.renewal);
    assert.ok(due >= 90 && due <= 120);
    if (row.id !== "K-30") assert.equal(row.comparable, "Y");
    if (!["K-23", "K-30"].includes(row.id)) assert.equal(row.checked, row.through);
  }
  assert.deepEqual(forId("K-42").map(r => [r.source, r.gap]), [["A", "45"], ["B", "44"]]);
  const [unknown] = forId("K-08");
  assert.deepEqual([unknown.source, unknown.critical], ["A", "?"]);
  assert.equal(forId("K-17")[0].previous, "0");
  const [ready] = forId("K-23");
  assert.deepEqual([ready.previous, ready.latest, ready.gap, ready.critical], ["10", "0", "0", "0"]);
  assert.equal(daysBetween(ready.checked, ready.through), 7);
  assert.equal(100 * (ready.previous - ready.latest) / ready.previous, 100);
  const [stale] = forId("K-30");
  assert.equal(daysBetween(stale.checked, stale.through), 8);
  assert.deepEqual([stale.critical, stale.comparable], ["1", "N"]);
  const pack = readFileSync(new URL(file, bundle), "utf8");
  assert.match(pack, /Flag K-30’s incident immediately/);
  assert.match(pack, /Only K-23 is Ready.*100%.*1 Ready, 4 Hold and 0 Exclude/);
});

test("K-23 date variations isolate the contract limit from activity coverage", () => {
  const pack = readFileSync(new URL(file, bundle), "utf8");
  const cases = [...pack.matchAll(/^\| (\S+) \| (\S+) \| (Ready|Hold) \|$/gm)];
  const review = "2027-01-01";
  const offsets = cases.map(([, checked, through, status]) => {
    const age = checked === "?" ? null : daysBetween(checked, review);
    const lag = through === "?" ? null : daysBetween(through, review);
    const fresh = age !== null && age >= 0 && age <= 7 && lag === 0;
    assert.equal(status, fresh ? "Ready" : "Hold", [checked, through].join(" / "));
    return [age, lag];
  });
  assert.deepEqual(offsets, [[0, 0], [7, 0], [8, 0], [null, 0], [-1, 0], [7, null], [7, 1], [7, -1]]);
});

test("K-08 scope takes precedence over missing tickets across sources, without losing urgent flags", () => {
  const pack = readFileSync(new URL(file, bundle), "utf8");
  const cases = [...pack.matchAll(/^\| (\S+) \| (\S+) \| (\S+) \| (Hold|Exclude) \| (Yes|No) \|$/gm)];
  assert.match(pack, /verified closed opt-out gives Exclude.*second source with an open opt-out.*Hold/);
  // A always lacks a count. Only an agreed, verified out-of-window date can exclude it here.
  const variations = cases.map(([, a, b, tickets, status, flag]) => {
    const due = daysBetween("2027-01-01", a);
    const agreed = b === "—" || a === b;
    const outside = Number.isFinite(due) && (due < 90 || due > 120);
    assert.equal(status, agreed && outside ? "Exclude" : "Hold", [a, b].join(" / "));
    assert.equal(flag, Number(tickets) > 0 ? "Yes" : "No");
    return [due, b, tickets];
  });
  assert.deepEqual(variations, [
    [89, "—", "—"], [90, "—", "—"], [120, "—", "—"], [121, "—", "—"],
    [121, "?", "1"], [121, "2027-04-12", "1"], [121, "2027-05-02", "1"],
  ]);
});
