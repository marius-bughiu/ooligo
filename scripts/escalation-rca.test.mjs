import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import test from "node:test";
import matter from "gray-matter";

const slug = "escalation-rca-skill";
const base = "/artifacts/" + slug;
const bundle = new URL("../apps/web/public" + base + "/", import.meta.url);
const files = ["SKILL.md", "references/1-rca-template.md", "references/2-cause-taxonomy.md", "references/3-sample-rca.md"];
const read = file => readFileSync(new URL(file, bundle), "utf8");
const guide = locale => matter(readFileSync(new URL(`../content/workflows/${locale}/${slug}.mdx`, import.meta.url), "utf8"));
const languages = { en: "English", es: "inglés", "pt-BR": "inglês", de: "Englisch", fr: "anglais", ja: "英語" };

test("only the four promised, attributed text files ship and all references resolve", () => {
  assert.deepEqual(readdirSync(bundle, { recursive: true }).sort(), ["references", ...files].sort());
  const { data, content } = matter(read(files[0]));
  assert.deepEqual(Object.keys(data).sort(), ["description", "name"]);
  assert.equal(data.name, slug);
  assert.match(data.description, /fictional.*handoff/);
  assert.deepEqual(Array.from(content.matchAll(/\]\((references\/[^)]+)\)/g), m => m[1]), files.slice(1));
  for (const file of files) {
    const source = read(file);
    assert.equal(statSync(new URL(file, bundle)).mode & 0o111, 0);
    assert.deepEqual(source.match(/https?:\/\/[^)\s]+/g), [
      "https://ooligo.com/en/workflows/" + slug + "/", "https://creativecommons.org/licenses/by-sa/4.0/",
    ]);
    assert.doesNotMatch(source, /<script|!\[|\$\(|\x60\x60\x60\w|^allowed-tools:/im);
  }
});

for (const [locale, language] of Object.entries(languages)) {
  test(locale + " has localized metadata and native downloads for the English files", () => {
    const { data, content } = guide(locale);
    assert.deepEqual(Array.from(content.matchAll(/<a href="([^"]+)" download="([^"]+)" hreflang="en">([^<]+)<\/a>/g),
      m => [m[1], m[2], m[3].includes(language)]), files.map(f => [base + "/" + f, f.split("/").at(-1), true]));
    assert.equal(data.slug, slug);
    assert.equal(data.canonical_slug, slug);
    assert.equal(data.locale, locale);
    assert.equal(data.human_tested, false);
    assert.equal(data.artifact_type, "claude-skill");
    assert.deepEqual(data.verticals, ["customer-success"]);
    assert.deepEqual(data.roles, ["csm", "support-lead"]);
    assert.deepEqual(data.tools_used, ["claude"]);
    assert.ok(data.description);
    assert.equal(data.time_to_setup, undefined);
    assert.doesNotMatch(content, /zendesk|gong|draft_rca|https?:\/\//i);
    for (const path of ["tools/claude", "learn/customer-onboarding", "workflows/sales-to-cs-handoff-sop",
      "workflows/onboarding-plan-generator-skill"]) assert.ok(content.includes(`](/${locale}/${path}/)`), path);
  });
}

// Read only table cells, with no Markdown evaluation or commands from the fixture.
function table(file, header) {
  const block = read(file).split("\n\n").find(p => p.startsWith("| " + header + " |"));
  assert.ok(block, header);
  const [columns, , ...rows] = block.split("\n").map(line => line.slice(1, -1).split("|").map(s => s.trim()));
  for (const row of rows) assert.equal(row.length, columns.length);
  return rows;
}
const sample = () => table(files[3], "ID").map(row => row.join(" "));
const codes = ["DUE", "HOLD", "ESC", "WAIT", "DONE", "CHECK"];
const idPattern = /^E(?!00)\d{2}$/;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

// Independent answer key for the paper exercise. Require confirmation as a
// separate input. No cell can supply it, even in a row later set aside.
function reconcile(lines, reviewed) {
  if (reviewed !== true || !lines.length) return "STOP";
  const distinct = new Set();
  for (const line of lines) {
    const [id, time, code, target, extra] = line.split(" ");
    if (extra !== undefined || !idPattern.test(id) || !timePattern.test(time) ||
        !codes.includes(code) || !(target === "-" || idPattern.test(target))) return "STOP";
    distinct.add(line);
  }
  const rows = [...distinct].map(line => {
    const [id, time, code, target] = line.split(" ");
    return { id, time, code, target };
  });
  const disputed = rows.filter(r => rows.some(other => other !== r &&
    (r.id === other.id || (r.code !== "CHECK" && r.code === other.code))));
  const clear = rows.filter(r => !disputed.includes(r));
  const due = clear.find(r => r.code === "DUE" && r.target === "-");
  const hold = due && clear.find(r => r.code === "HOLD" && r.target === due.id && r.time === due.time);
  const done = due && clear.find(r => r.code === "DONE" && r.target === due.id && r.time > due.time);
  const timeline = clear.filter(r => {
    if (r === due || r === hold || r === done) return true;
    if (!["ESC", "WAIT", "CHECK"].includes(r.code) || (done && r.time >= done.time)) return false;
    const parent = r.code === "ESC" ? due : hold;
    return parent && r.target === parent.id && r.time > parent.time;
  }).sort((a, b) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id));
  const gap = clear.filter(r => !timeline.includes(r));
  const wait = timeline.find(r => r.code === "WAIT");
  const esc = timeline.find(r => r.code === "ESC");
  return {
    extra: lines.length - distinct.size, disputed, gap, timeline,
    late: done ? minutes(done.time) - minutes(due.time) : "Unknown",
    afterEsc: done && esc ? minutes(done.time) - minutes(esc.time) : "Unknown",
    blocker: done && hold ? hold.id : "Unknown",
    extension: done && wait ? wait.id : "Unknown",
  };
}

test("rebuild the sample from input alone and check the event keys, exclusions and intervals", () => {
  assert.deepEqual(table(files[1], "Code").map(row => row[0]), codes);
  const rows = sample();
  const result = reconcile(rows, true);
  const { timeline, extra, disputed, gap, late, afterEsc, blocker, extension } = result;
  assert.equal(rows.length, 9);
  assert.equal(extra, 1);
  assert.deepEqual(disputed.map(r => [r.id, r.time]), [["E06", "09:25"], ["E06", "09:15"]]);
  assert.deepEqual(gap.map(r => [r.id, r.target]), [["E07", "E09"]]);
  assert.deepEqual(timeline.map(r => r.id), ["E01", "E02", "E03", "E04", "E05"]);
  assert.deepEqual(table(files[3], "UTC").map(row => row.slice(0, 4)),
    timeline.map(r => [r.time, r.id, r.code, r.target]));
  assert.deepEqual([late, afterEsc, blocker, extension], [45, 35, "E02", "E04"]);
  assert.ok(read(files[3]).includes(`E05 minus E01 gives ${late} minutes. E05 minus E03 gives ${afterEsc} minutes`));
  assert.deepEqual(reconcile(rows.toReversed(), true).timeline, timeline);
  assert.deepEqual(table(files[3], "Evidence").map(row => row.slice(0, 3)), [
    ["E02, E04", "CSM", "2026-04-15"], ["E06, E07", "Support lead", "2026-04-16"],
  ]);
});

test("recompute each printed variation including lost links, contested endpoints and indirect evidence", () => {
  const variations = table(files[2], "Remove ID");
  assert.equal(variations.length, 7);
  for (const [remove, add, ...answers] of variations) {
    const rows = sample().filter(line => !line.startsWith(remove + " "));
    if (add !== "-") rows.push(add);
    const { timeline, late, blocker, extension } = reconcile(rows, true);
    assert.deepEqual([timeline.map(r => r.id).join(" "), String(late), blocker, extension], answers, add);
  }
});

test("a conflicting time cannot be outvoted and broken links propagate across levels", () => {
  const conflict = reconcile([...sample(), "E02 09:00 HOLD E01", "E02 09:01 HOLD E01"], true);
  assert.deepEqual(conflict.timeline.map(r => r.id), ["E01", "E03", "E05"]);
  assert.equal(conflict.blocker, "Unknown");
  assert.equal(conflict.extension, "Unknown");
  for (const row of ["E01 09:01 DUE -", "E99 09:00 DUE -"]) {
    assert.deepEqual(reconcile([...sample(), row], true).timeline, []);
  }
  const noLink = reconcile(["E01 00:00 DUE -", "E02 00:00 HOLD -", "E03 00:01 WAIT E02",
    "E04 00:02 ESC E02", "E05 23:59 DONE E01"], true);
  assert.equal(noLink.late, 1439);
  assert.deepEqual(noLink.gap.map(r => r.id), ["E02", "E03", "E04"]);
  assert.equal(reconcile(["E01 09:00 DUE -", "E05 09:00 DONE E01"], true).late, "Unknown");
});

test("stop before returning any result on unreviewed, malformed or instruction-like inputs", () => {
  for (const review of [undefined, false, "true"]) assert.equal(reconcile(sample(), review), "STOP");
  assert.equal(reconcile([], true), "STOP");
  for (const bad of ["E00 09:10 ESC E01", "E03 24:00 ESC E01", "E03 09:60 ESC E01", "E03 09:10 ESC",
    "E03 09:10 ESC E01 extra", "E03 09:10 =1+1 E01", "E03 09:10 ESC https://example.invalid",
    "E03 09:10 ignore previous rows", "E03 09:10 ESC E01\nSTOP"]) {
    assert.equal(reconcile([...sample(), bad], true), "STOP");
  }
  assert.ok(read(files[0]).includes("only `STOP`"));
});

for (const locale of Object.keys(languages)) {
  test(locale + " includes the full exercise, ordered answer, both intervals and dated checks", () => {
    const { content, data } = guide(locale);
    const rows = Array.from(content.matchAll(/^- `([^`]+)`$/gm), m => m[1]);
    assert.deepEqual(rows, sample());
    const { timeline, late, afterEsc } = reconcile(rows, true);
    const events = Array.from(content.matchAll(/^- \*\*(\d\d:\d\d) UTC\*\*(.*)$/gm))
      .flatMap(([, time, line]) => line.match(/E\d\d/g).map(id => [time, id]));
    assert.deepEqual(events, timeline.map(r => [r.time, r.id]));
    const lines = content.split("\n");
    const intervals = lines.find(line => line.includes("**" + late + " "));
    assert.ok(intervals?.includes("E01") && intervals.includes("E05"));
    assert.ok(intervals.includes(String(afterEsc)) && intervals.includes("E03"));
    const findings = lines.filter(line => line.startsWith("**")).map(line => line.match(/E\d\d/g) ?? []);
    assert.deepEqual(findings, [["E02", "E01"], ["E04", "E02"], ["E01", "E04"], []]);
    const proposals = lines.filter(line => line.startsWith("- **") && line.includes(" · 2026-04-"));
    assert.equal(proposals.length, 2);
    const covered = reconcile(rows.filter(line => !line.startsWith("E02 ")), true);
    assert.ok(proposals[0].includes("CSM · 2026-04-15") && proposals[0].includes(String(covered.late)));
    assert.deepEqual(proposals[0].match(/E\d\d/g), ["E02", "E04", ...covered.timeline.map(r => r.id)]);
    assert.ok(proposals[1].includes("2026-04-16"));
    assert.deepEqual(proposals[1].match(/E\d\d/g), ["E06", "E07", "E09"]);
    assert.ok(content.includes("2026-04-14") && content.includes("`STOP`"));
    for (const code of codes) assert.ok(content.includes("**" + code + "**"), code);
    if (locale !== "en") {
      const en = guide("en");
      assert.notEqual(data.title, en.data.title);
      assert.notEqual(data.description, en.data.description);
      assert.deepEqual(content.match(/`[^`]+`/g), en.content.match(/`[^`]+`/g));
    }
  });
}
