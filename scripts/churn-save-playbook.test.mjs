import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import matter from "gray-matter";

const slug = "churn-save-playbook-sop";
const base = `/artifacts/${slug}/`;
const bundle = new URL(`../apps/web/public${base}`, import.meta.url);
const files = ["churn-save-sop.md", "save-plan-template.md", "slack-escalation-template.md"];
const read = name => readFileSync(new URL(name, bundle), "utf8");

test("the complete download is three offline Markdown files with valid sibling references", () => {
  assert.deepEqual(readdirSync(bundle).sort(), files);
  for (const name of files) {
    const text = read(name);
    assert.match(text, /^# .+/);
    assert.match(text, /fictional/i);
    assert.match(text, /local/i);
    assert.doesNotMatch(text, /https?:|mailto:|<\w|```|~~~|\]\(|^ {4}/im);
    assert.doesNotMatch(text, /(?:enter|paste|supply|provide).*(?:secret|password|token|key)/i);
    for (const [ref] of text.matchAll(/[\w-]+\.md\b/g)) assert.ok(files.includes(ref), ref);
  }
  for (const name of files.slice(1)) assert.ok(read(files[0]).includes(name));
});

test("plan and local draft carry the same fictional case through the decision", () => {
  const sop = read(files[0]);
  assert.match(sop, /below 50.*at least 15 points in one cycle/);
  assert.match(sop, /strictly above USD 100,000/);
  assert.match(sop, /at least 30 elapsed calendar days/);
  assert.match(sop, /replay adds no plan, deadline or draft/);
  assert.match(sop, /Missing ARR blocks only the revenue test/);
  for (const name of files) {
    const text = read(name).split("## Fictional")[1];
    assert.match(text, /F-17/);
    assert.match(text, /64 → 49/);
    assert.match(text, /2026-03-02/);
    assert.match(text, /2026-04-01/);
    assert.match(text, /2026-04-02/);
    assert.match(text, /8 → 3/);
    assert.match(text, /CSM-2/);
    assert.match(text, /CS lead/);
    assert.match(text, /pending/i);
    assert.match(text, /ARR equals the cutoff/);
  }
  for (const name of files.slice(1)) {
    const blank = read(name).split("## Fictional")[0];
    for (const field of ["Owner", "Trigger", "Evidence", "Unknowns", "Decision", "Next check", "Approval"]) {
      assert.ok(blank.includes(`${field} · [`), `${name} needs a fillable ${field} field`);
    }
  }
  assert.match(read(files[2]), /do not post/i);
});

test("the plan supplies the inputs to reproduce the weekly diagnosis rate", () => {
  const [blank, example] = read(files[1]).split("## Fictional plan");
  for (const field of ["Case", "Diagnosis due", "Diagnosis completed", "ARR band", "Action", "Approval"]) {
    assert.ok(blank.includes(`- ${field} · [`), field);
    assert.ok(example.includes(`- ${field} · `), field);
  }
  assert.match(blank, /Action · .*selection date/);
  assert.match(blank, /Approval · .*request date.*due date.*decision date/);
  assert.match(example, /Action · .*2026-03-05.*2026-03-09/);
  assert.match(example, /Timing · .*2026-03-02.*2026-03-09.*2026-04-01/);
  for (const name of files.slice(1)) {
    assert.match(read(name), /Approval · Requested 2026-04-01.*2026-04-02/);
  }
  const due = example.match(/^- Diagnosis due · (\d{4}-\d\d-\d\d)$/m)?.[1];
  const completed = example.match(/^- Diagnosis completed · (\d{4}-\d\d-\d\d)$/m)?.[1];
  assert.equal(due, "2026-03-04");
  assert.equal(completed, due);
  const report = read(files[0]);
  assert.match(report, /2026-03-02.*2026-03-08.*1\/1.*2026-03-05.*0\/1/);
  // Count each plan once by due week. Missing completions never earn credit.
  const week = plans => {
    const cases = new Map(plans.map(p => [p.id, p]));
    const dueThisWeek = [...cases.values()].filter(p => p.due >= "2026-03-02" && p.due <= "2026-03-08");
    const onTime = dueThisWeek.filter(p => /^\d{4}-\d\d-\d\d$/.test(p.completed) && p.completed <= p.due);
    return dueThisWeek.length ? `${onTime.length}/${dueThisWeek.length}` : null;
  };
  const plan = { id: "F-17", due, completed };
  assert.equal(week([plan, plan]), "1/1");
  for (const late of ["2026-03-05", "pending", "unknown", ""]) {
    assert.equal(week([{ ...plan, completed: late }]), "0/1");
  }
  assert.equal(week([plan, { id: "F-18", due }, { id: "F-19", due: "2026-03-09", completed }]), "1/2");
  assert.equal(week([]), null);
});

test("the operational steps use the approved settings, including recovery and review dates", () => {
  const [steps, example] = read(files[0]).split("## Triage once")[1].split("## Fictional rehearsal");
  assert.doesNotMatch(steps.replace(/^\d+\. /gm, ""), /\d/);
  assert.match(steps, /at or above the approved red cutoff.*below it/);
  assert.match(steps, /at least the approved drop/);
  assert.match(steps, /recovery.*approved red cutoff/i);
  assert.match(steps, /approved duration/);
  assert.match(steps, /approved review date/);
  assert.match(example, /64 → 59.*50.*monitor.*60.*open.*60/);
  assert.doesNotMatch(read(files[1]).split("## Fictional plan")[0], /day 30/);
});

const locales = {
  en: [/English/, /fictional/i, "Monitor", "Plan", "Escalate", "Verify"],
  es: [/inglés/, /fictici/, "Observar", "Plan", "Escalar", "Verificar"],
  "pt-BR": [/inglês/, /fictíci/, "Monitorar", "Plano", "Escalar", "Verificar"],
  de: [/Englisch/, /fiktiv/i, "Beobachten", "Plan", "Eskalieren", "Prüfen"],
  fr: [/anglais/, /ficti/, "Surveiller", "Plan", "Escalader", "Vérifier"],
  ja: [/英語/, /架空/, "経過観察", "計画", "エスカレーション", "要確認"],
};

for (const [locale, [language, fiction, monitor, plan, escalate, verify]] of Object.entries(locales)) {
  const page = new URL(`../content/workflows/${locale}/${slug}.mdx`, import.meta.url);
  const { data, content } = matter(readFileSync(page, "utf8"));

  test(`${locale} preserves the SOP and links all English files directly`, () => {
    assert.equal(data.slug, slug);
    assert.equal(data.canonical_slug, slug);
    assert.equal(data.locale, locale);
    assert.equal(data.artifact_type, "sop");
    assert.equal(data.human_tested, false);
    assert.deepEqual(data.tools_used, ["gainsight", "slack"]);
    assert.deepEqual(data.verticals, ["customer-success"]);
    assert.deepEqual(data.roles, ["csm"]);
    assert.ok(data.description);
    const links = [...content.matchAll(/<a href="([^"]+)" download="([^"]+)"[^>]*>([^<]+)<\/a>/g)];
    assert.deepEqual(links.map(([, href, name]) => [href, name]), files.map(name => [base + name, name]));
    for (const [, , , label] of links) assert.match(label, language);
    assert.equal(content.match(/\/artifacts\//g)?.length, files.length);
    for (const ref of ["workflows/customer-health-score-n8n", "workflows/cs-health-score-builder-skill",
      "learn/customer-health-score", "tools/gainsight", "tools/slack"]) {
      assert.ok(content.includes(`](/${locale}/${ref}/)`), ref);
    }
  });

  test(`${locale} separates plan triggers from escalation at the boundaries`, () => {
    assert.match(content, fiction);
    for (const token of ["8 → 3", "2026-02-23", "2026-03-02", "2026-03-04", "2026-03-09", "2026-04-06", "2026-04-30"]) {
      assert.ok(content.includes(token), token);
    }
    assert.match(content, /^> F-17 · 2026-04-01 .*CSM-2.*49.*2026-04-02/m);
    assert.match(content, /^3\. .*50.*50.*15/m);
    assert.match(content, /^- .*50.*ARR.*100[.,\u00a0]000/m);
    assert.match(content, /^- .*30.*\b0\b.*50/m);

    // The pair is from the initial alert. Later readings stay at 49 unless varied below.
    const rows = [...content.matchAll(/^- (\d+|—) → (\d+) · (\d+|—) · (\d+) · \*\*([^*]+)\*\*.*$/gm)];
    assert.deepEqual(rows.map(row => row.slice(1, 5).join("/")), [
      "64/50/100/0", "65/50/100/0", "50/49/100/0", "64/49/100/0", "64/49/101/0",
      "—/49/100/0", "64/49/—/0", "64/49/100/29", "64/49/100/30",
    ]);
    function decide([, before, now, arr, day], {
      red = 50, drop = 15, cutoff = 100, duration = 30, switched = false, latest = Number(now),
    } = {}) {
      if (before === "—") return verify;
      const crossing = Number(before) >= red && Number(now) < red;
      if (!crossing && Number(before) - Number(now) < drop) return monitor;
      const target = Number(now) < red ? red : Number(before);
      if (switched || (latest < red && Number(arr) > cutoff)) return escalate;
      if (Number(day) >= duration && latest < target) return escalate;
      return latest < red && arr === "—" ? verify : plan;
    }
    for (const row of rows) {
      assert.equal(row[5], decide(row), row[0]);
      if (Number(row[4]) > 0) {
        const date = new Date(Date.UTC(2026, 2, 2 + Number(row[4]))).toISOString().slice(0, 10);
        assert.ok(row[0].includes(date), date);
      }
    }
    const variation = content.slice(rows.at(-1).index + rows.at(-1)[0].length);
    assert.match(variation, /101[.,\u00a0]000.*5.*30.*50/);
    const answers = [...variation.matchAll(/\*\*([^*]+)\*\*/g)].map(m => m[1]);
    assert.match(variation, /64 → 59.*50.*60.*60/);
    const changed = [null, 64, 59, 100, 0];
    assert.deepEqual(answers, [
      decide(rows[4], { cutoff: 101 }), decide(rows[6], { switched: true }),
      decide(changed), decide(changed, { red: 60 }),
    ]);
    assert.equal(decide(changed, { drop: 5 }), plan);
    assert.equal(decide([null, 64, 60, 100, 0], { red: 60 }), monitor);
    assert.equal(decide(rows[8], { latest: 50 }), plan);
    assert.equal(decide(rows[8], { red: 60, latest: 59 }), escalate);
    assert.equal(decide(rows[8], { red: 60, latest: 60 }), plan);
    assert.equal(decide(rows[7], { duration: 29 }), escalate);
    assert.match(content, /2026-03-02.*2026-03-08.*F-17.*2026-03-04.*1\/1.*2026-03-05.*0\/1/);
  });
}
