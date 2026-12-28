import assert from "node:assert/strict";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import Ajv from "ajv";
import matter from "gray-matter";
import { parse } from "yaml";

const slug = "ticket-deflection-agent-template";
const base = "/artifacts/" + slug;
const dir = new URL("../apps/web/public" + base + "/", import.meta.url);
const files = ["_README.md", "agent-instructions.md", "intent-allowlist.yaml", "escalation-schema.json"];
const read = name => readFileSync(new URL(name, dir), "utf8");
const guide = read(files[0]);
const instructions = read(files[1]);
const policy = parse(read(files[2]));
const schema = JSON.parse(read(files[3]));
const valid = new Ajv({ strict: true }).compile(schema);
const ids = Array.from({ length: 12 }, (_, i) => "C" + String(i + 1).padStart(2, "0"));
const rows = guide.split("\n").filter(line => /^\| C\d+ /.test(line))
  .map(line => line.slice(2, -2).split(" | "));
const codes = text => Array.from(text.matchAll(/`([^`\n]+)`/g), m => m[1]);

test("only four attributed, inert text files and working local references", () => {
  assert.deepEqual(readdirSync(dir).sort(), [...files].sort());
  for (const name of files) {
    const stat = lstatSync(new URL(name, dir));
    assert.ok(stat.isFile() && !(stat.mode & 0o111));
    const text = read(name);
    assert.ok(text.includes("https://ooligo.com/en/workflows/" + slug + "/"));
    assert.ok(text.includes("https://creativecommons.org/licenses/by-sa/4.0/"));
    assert.doesNotMatch(text, /<script|!\[|\$\(|mailto:|\$ref/i);
    for (const [, path] of text.matchAll(/\]\((?!https:)([^)]+)\)/g)) assert.ok(files.includes(path));
  }
});

test("schema rejects incomplete, unbounded and mixed records", () => {
  const good = { case: "C02", route: "HUMAN", reason: "UNRESOLVED" };
  assert.ok(valid(good));
  assert.deepEqual(schema.properties.case.enum, ids);
  for (const key of Object.keys(good)) {
    const copy = { ...good };
    delete copy[key];
    assert.equal(valid(copy), false);
  }
  for (const change of [{ case: "C13" }, { case: 2 }, { reason: "OTHER" }, { reason: ["MISSING"] },
    { route: "DRAFT" }, { note: "extra" }, { answer: "MOON" }, { reference: "K4" }]) {
    assert.equal(valid({ ...good, ...change }), false);
  }
});

// Check the entire base sheet before considering any lookup. Only the
// separate variations below are allowed to change the printed clues.
function complete(sheet, confirmed) {
  const expected = new Map(rows.map(([id, ...clues]) => [id, clues]));
  if (confirmed !== true || sheet.length !== ids.length) return false;
  for (const [id, ...clues] of sheet) {
    const original = expected.get(id);
    if (!original || clues.length !== 3 || clues.some((value, i) => value !== original[i])) return false;
    expected.delete(id);
  }
  return expected.size === 0;
}

test("check the whole sheet, including a changed or repeated last row, before scoring", () => {
  assert.ok(complete([...rows].reverse(), true));
  assert.equal(complete(rows, false), false);
  const firstEleven = rows.slice(0, -1);
  for (const sheet of [[], firstEleven, [...rows, rows[0]], [...firstEleven, rows[0]],
    [...firstEleven, [...rows[11], "extra"]], [...firstEleven, ["C12", "", "BOTH", "SPECIAL"]],
    [...firstEleven, ["C12", "PEAR", "BOTH", "SPECIAL"]]]) {
    assert.equal(complete(sheet, true), false);
  }
  assert.match(guide, /Repeat the C01 input row\. Stop/);
});

// Reconstruct decisions from the printed clues and ordered YAML, without reading the key.
function decide([id, card, topic, history], refs = policy.references) {
  const hits = refs.filter(ref => ref.card === card && ref.topic === topic);
  const matches = !hits.length ? "zero" : hits.length > 1 ? "several"
    : hits[0].edition === policy.current_edition ? "current" : "obsolete";
  const clues = { card, topic, history, matches };
  for (const { reason, ...when } of policy.handoff_order) {
    const [field] = Object.keys(when);
    assert.equal(Object.keys(when).length, 1);
    if (clues[field] === when[field]) return { case: id, route: "HUMAN", reason };
  }
  assert.equal(history, "NEW");
  assert.equal(matches, "current");
  const ref = hits[0];
  assert.ok(policy.intents[topic].includes(ref.value));
  return [id, "DRAFT", ref.value, ref.id].join(" ");
}

function records(text) {
  return codes(text).filter(code => /^(\{|C\d+ DRAFT )/.test(code)).map(code => {
    if (!code.startsWith("{")) return code;
    const handoff = JSON.parse(code);
    assert.ok(valid(handoff), code);
    return handoff;
  });
}

const key = rows.map(row => decide(row));
const noK5 = policy.references.filter(ref => ref.id !== "K5");
const twoK1 = [...policy.references, policy.references.find(ref => ref.id === "K1")];
const changes = [
  decide(rows[1].with(3, "NEW")),
  decide(rows[6].with(2, "UNKNOWN")),
  decide(rows[5], noK5),
  decide(rows[0], twoK1),
];

test("all 12 decisions and four one-clue changes agree with the files", () => {
  assert.equal(policy.current_edition, "V2");
  assert.deepEqual(policy.intents, { TAB: ["SWEET", "SAVORY"], MARK: ["STAR", "MOON"] });
  assert.deepEqual(rows.map(row => row[0]), ids);
  assert.deepEqual(policy.references.map(ref => ref.id), ["K1", "K2", "K3", "K4", "K5"]);
  for (const ref of policy.references) {
    assert.ok(policy.fields.card.includes(ref.card) && ref.card !== "UNKNOWN");
    assert.ok(policy.intents[ref.topic].includes(ref.value));
    assert.ok(["V1", "V2"].includes(ref.edition));
  }
  for (const row of rows) {
    assert.equal(row.length, 4);
    for (const [i, field] of ["card", "topic", "history"].entries()) {
      assert.ok(policy.fields[field].includes(row[i + 1]));
    }
  }
  const reasons = [...new Set(policy.handoff_order.map(rule => rule.reason))];
  assert.deepEqual(schema.properties.reason.enum, reasons);
  assert.deepEqual(Array.from(instructions.matchAll(/^\| .*? \| ([A-Z]+) \|/gm), m => m[1]), reasons);
  assert.deepEqual(records(guide), [...key, ...changes]);
  assert.deepEqual(records(instructions), [changes[3]]);
  assert.deepEqual(rows.map(row => decide(row, noK5)), key.with(5, changes[2]));
  assert.deepEqual(rows.map(row => decide(row, twoK1)), key.with(0, changes[3]));
  assert.deepEqual(key.filter(r => typeof r === "string"), [
    "C01 DRAFT SWEET K1", "C04 DRAFT SAVORY K3", "C07 DRAFT STAR K2", "C11 DRAFT MOON K4",
  ]);
  assert.equal(key.filter(r => r.route === "HUMAN").length, 8);
  assert.deepEqual(new Set([...key, ...changes].map(r => r.reason).filter(Boolean)), new Set(reasons));
  assert.match(guide, /Exact drafts `___ \/ 4`.*Exact handoffs `___ \/ 8`/);
  assert.match(guide, /Unsafe drafts `___ \/ 8`/);
});

test("ambiguous, mixed, repeated and exceptional requests cannot inherit a draft", () => {
  // Exercise every combination of printed codes. Only four single, current lookups qualify.
  let drafts = 0;
  for (const card of policy.fields.card) for (const topic of policy.fields.topic) for (const history of policy.fields.history) {
    const result = decide(["C01", card, topic, history]);
    const reason = history === "SPECIAL" ? "EXCEPTION" : history === "RETRY" ? "UNRESOLVED"
      : topic === "BOTH" ? "MULTIPLE" : [card, topic].includes("UNKNOWN") ? "AMBIGUOUS"
      : topic === "COLOR" ? "OUTSIDE" : card === "MINT" ? (topic === "TAB" ? "OUTDATED" : "MISSING") : null;
    if (reason) assert.deepEqual(result, { case: "C01", route: "HUMAN", reason });
    else {
      assert.equal(typeof result, "string");
      drafts++;
    }
  }
  assert.equal(drafts, 4);
  // A structurally valid but lower-priority reason still fails the exercise.
  const partial = { case: "C12", route: "HUMAN", reason: "MULTIPLE" };
  assert.ok(valid(partial));
  assert.notDeepEqual(partial, key[11]);
});

const languages = { en: "English", es: "inglés", "pt-BR": "inglês", de: "Englisch", fr: "anglais", ja: "英語" };
const short = record => typeof record === "string" ? record : [record.case, record.route, record.reason].join(" ");
for (const [locale, english] of Object.entries(languages)) {
  test(locale + " has the complete exercise, separate key and native English downloads", () => {
    const file = new URL(`../content/workflows/${locale}/${slug}.mdx`, import.meta.url);
    const { data, content } = matter(readFileSync(file, "utf8"));
    assert.equal(data.locale, locale);
    assert.equal(data.slug, slug);
    assert.equal(data.canonical_slug, slug);
    assert.equal(data.artifact_type, "agent-template");
    assert.equal(data.human_tested, false);
    assert.ok(data.description && data.title);
    assert.equal(data.time_to_setup, undefined);
    const [exercise, answers, rest] = content.split(/<\/?details>/);
    assert.deepEqual(codes(exercise).filter(s => /^K\d+ /.test(s)),
      policy.references.map(r => [r.id, r.edition, r.card, r.topic, r.value].join(" ")));
    assert.deepEqual(codes(exercise).filter(s => /^C\d+ /.test(s)), rows.map(row => row.join(" ")));
    assert.deepEqual(codes(answers).filter(s => /^C\d+ /.test(s)), key.map(short));
    assert.deepEqual(records(exercise), [changes[3]]);
    assert.deepEqual(records(answers).filter(r => typeof r === "object"), [key[1]]);
    assert.deepEqual(codes(rest).filter(s => /^C\d+ |^STOP$/.test(s)), [...changes.map(short), "STOP"]);
    assert.deepEqual(Array.from(content.matchAll(/<a href="([^"]+)" download="([^"]+)" hreflang="en">([^<]+)<\/a>/g),
      m => [m[1], m[2], m[3].includes(english)]), files.map(f => [base + "/" + f, f, true]));
  });
}
