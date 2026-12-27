import assert from "node:assert/strict";
import { test } from "node:test";
import matter from "gray-matter";
import { triage, weeklyEvidence } from "./triage-link-rot.mjs";

const url = "https://vendor.example/contact";
const flag = (day, status = "DEAD", target = url) => `2026-12-${day} ${status} ${target}`;
const streak = [flag(20), flag("06"), flag(13, "FLAKY")];
const evidence = (rows, options) => weeklyEvidence(rows.join("\n"), options).reports[0];

test("supports a streak only on three distinct scheduled Sundays, independent of input order", () => {
  const { dates, reports } = weeklyEvidence(["# failures", ...streak, flag(13, "FLAKY")].join("\r\n"));
  assert.deepEqual(dates, ["2026-12-06", "2026-12-13", "2026-12-20"]);
  assert.deepEqual(reports[0].status, [["DEAD"], ["FLAKY"], ["DEAD"]]);
  assert.equal(reports[0].threeWeeklyFailures, "confirmed");
});

test("missing records, intervening checks and conflicts leave the streak unconfirmed", () => {
  for (const rows of [
    ["2026-11-15 FLAKY " + url, flag(13, "FLAKY"), flag(20, "FLAKY")],
    [flag("06"), flag("06"), flag(20)],
    [...streak, flag(15)],
    [...streak, flag(13, "AUTH")],
    [...streak, flag(13, "redirect-domain-change") + " -> https://new.example/"],
    [...streak, flag(27, "AUTH", "https://another.example")],
  ]) assert.equal(evidence(rows).threeWeeklyFailures, "unconfirmed");
});

test("a dated audit uses only evidence through that Sunday and never assumes a missing check succeeded", () => {
  const rows = [...streak, flag(27, "AUTH")];
  const older = evidence(rows, { asOf: "2026-12-20" });
  assert.equal(older.threeWeeklyFailures, "confirmed");
  assert.equal(older.lastLogged, "2026-12-20");
  assert.equal(evidence(rows).threeWeeklyFailures, "unconfirmed");
  assert.deepEqual(evidence(rows, { asOf: "2027-01-03" }).status, [["DEAD"], ["AUTH"], []]);
  assert.throws(() => evidence(rows, { asOf: "2026-12-21" }), /Sunday/);
  assert.throws(() => evidence(rows, { asOf: "2026-02-29" }), /Invalid/);
  assert.throws(() => evidence([...rows, "malformed line"]), /line 5/);
});

test("empty or partial logs communicate their limits and cannot confirm missing records", () => {
  assert.throws(() => weeklyEvidence("# No records\n"), /No dated entries.*--as-of/);
  const empty = weeklyEvidence("", { asOf: "2026-12-20", urls: [url] });
  assert.deepEqual(empty.reports[0].status, [[], [], []]);
  const partial = weeklyEvidence([...streak, "# Partial sweep", flag(27, "AUTH", "https://other.example")].join("\n"));
  assert.match(partial.coverage, /partial sweep/);
  assert.equal(partial.reports[0].threeWeeklyFailures, "unconfirmed");
});

function document(body, fields = "", locale = "en") {
  const raw = `---\nlocale: ${locale}\n${fields}---\n${body}`;
  const parsed = matter(raw);
  return {
    file: `content/tools/${locale}/vendor.mdx`, data: parsed.data, body: parsed.content,
    lineOffset: raw.slice(0, raw.length - parsed.content.length).split("\n").length - 1,
  };
}
const audit = (...documents) => triage(streak.join("\n"), documents).reports[0];

test("code, API templates and fenced examples are evidence for review, never reader links", () => {
  const report = audit(document([
    `POST \`${url}\``,
    `\`${url}<domain>/stats\``,
    "~~~sh", `curl ${url}`, "~~~",
    "\`\`\`md", `[example](${url})`, "\`\`\`",
  ].join("\n")));
  assert.equal(report.source, "code-only");
  assert.equal(report.threeWeeklyFailures, "confirmed");
  assert.deepEqual(report.sources.map(({ line }) => line), [4, 5, 7, 10]);
});

test("real fields and links in any locale take priority over code examples", () => {
  const code = document(`\`${url}\``);
  for (const field of ["website", "pricing_url", "affiliate_link", "download_url"]) {
    const report = audit(code, document("Preis", `${field}: "${url}"\n`, "de"));
    assert.equal(report.source, "link-or-field");
    assert.equal(report.sources[1].kind, field);
  }
  for (const text of [
    `[Contact](${url}#sales)`, `<${url}>`, `<a href={"${url}"}>Contact</a>`,
    `[Contact][contact]\n\n[contact]: ${url}`,
  ]) {
    const report = audit(code, document(text, "", "fr"));
    assert.equal(report.source, "link-or-field");
    assert.ok(report.sources.some((source) => source.kind === "href" && source.line === 4));
  }
});

test("prose stays visible for manual review and similarly named links do not count", () => {
  for (const text of [`See ${url}.`, `<!-- ${url} -->`]) {
    assert.equal(audit(document(text)).source, "review-mention");
  }
  assert.equal(audit(document(`[Sales](${url}-us)`, `website: ${url}?other=1\n`)).source, "not-found");
});

test("a requested URL without an observation still shows both code and link locations", () => {
  const mixed = document(`\`${url}\` or [the contact page](${url})`);
  const { reports } = triage(flag(20, "AUTH", "https://other.example"), [mixed], { urls: [url] });
  assert.equal(reports[0].lastLogged, null);
  assert.equal(reports[0].threeWeeklyFailures, "unconfirmed");
  assert.deepEqual(reports[0].sources.map(({ kind }) => kind).sort(), ["code", "href"]);
});
