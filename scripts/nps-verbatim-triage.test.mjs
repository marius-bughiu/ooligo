import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import test from "node:test";
import matter from "gray-matter";

const slug = "nps-verbatim-triage-skill";
const base = "/artifacts/" + slug;
const bundle = new URL("../apps/web/public" + base + "/", import.meta.url);
const files = ["SKILL.md", "references/1-theme-taxonomy.md", "references/2-output-format.md"];
const read = file => readFileSync(new URL(file, bundle), "utf8");
const guide = locale => matter(readFileSync(new URL(`../content/workflows/${locale}/${slug}.mdx`, import.meta.url), "utf8"));
const languages = { en: "English", es: "inglés", "pt-BR": "inglês", de: "Englisch", fr: "anglais", ja: "英語" };

test("the complete Markdown kit has a valid entry point, local references and attribution", () => {
  assert.deepEqual(readdirSync(bundle, { recursive: true }).sort(), ["references", ...files].sort());
  const { data, content } = matter(read(files[0]));
  assert.deepEqual(Object.keys(data).sort(), ["description", "name"]);
  assert.equal(data.name, slug);
  assert.match(data.description, /NPS/);
  assert.deepEqual(Array.from(content.matchAll(/\]\((references\/[^)]+)\)/g), m => m[1]), files.slice(1));
  for (const file of files) {
    assert.equal(statSync(new URL(file, bundle)).mode & 0o111, 0);
    assert.deepEqual(read(file).match(/https?:\/\/[^)\s]+/g), [
      "https://ooligo.com/en/workflows/" + slug + "/", "https://creativecommons.org/licenses/by-sa/4.0/",
    ]);
    assert.doesNotMatch(read(file), /<script|!\[|\$\(|^allowed-tools:|delighted|triage_nps/im);
  }
});

for (const [locale, language] of Object.entries(languages)) {
  test(locale + " offers three native English downloads and localized paper instructions", () => {
    const { data, content } = guide(locale);
    const links = content.matchAll(/<a href="([^"]+)" download="([^"]+)" hreflang="en">([^<]+)<\/a>/g);
    assert.deepEqual(Array.from(links, m => [m[1], m[2], m[3].includes(language)]),
      files.map(f => [base + "/" + f, f.split("/").at(-1), true]));
    assert.equal(data.locale, locale);
    assert.equal(data.slug, slug);
    assert.equal(data.canonical_slug, slug);
    assert.equal(data.human_tested, false);
    assert.equal(data.artifact_type, "claude-skill");
    assert.deepEqual(data.verticals, ["customer-success"]);
    assert.deepEqual(data.roles, ["cs-ops", "csm"]);
    assert.deepEqual(data.tools_used, ["claude"]);
    assert.equal(data.time_to_setup, undefined);
    assert.ok(data.description);
    assert.doesNotMatch(content, /delighted|triage_nps|\.csv|sonnet|https?:\/\//i);
    for (const file of files) assert.ok(content.includes("`" + file + "`"));
    if (locale !== "en") {
      const en = guide("en");
      assert.notEqual(data.title, en.data.title);
      assert.notEqual(data.description, en.data.description);
      assert.deepEqual(content.match(/`[^`]+`/g), en.content.match(/`[^`]+`/g));
    }
  });
}

// Parse cells as plain text. The interpretation key is separate from the printed
// answers. A score never participates in choosing a comment's labels.
function tables(text) {
  return text.split("\n\n").filter(p => p.startsWith("| ")).map(p => {
    const [header, , ...rows] = p.split("\n").map(line => line.slice(1, -1).split("|").map(s => s.trim()));
    for (const row of rows) assert.equal(row.length, header.length);
    return { header, rows };
  });
}
const bands = ["0–6", "7–8", "9–10"];
const labels = {
  en: ["Loading", "Steps", "Other", "Positive", "Neutral", "Negative", "Mixed", "Blank", "Total"],
  es: ["Carga", "Pasos", "Otro", "Positivo", "Neutral", "Negativo", "Mixto", "En blanco", "Total"],
  "pt-BR": ["Carregamento", "Passos", "Outro", "Positivo", "Neutro", "Negativo", "Misto", "Em branco", "Total"],
  de: ["Laden", "Schritte", "Sonstiges", "Positiv", "Neutral", "Negativ", "Gemischt", "Leer", "Gesamt"],
  fr: ["Chargement", "Étapes", "Autre", "Positif", "Neutre", "Négatif", "Mixte", "Vide", "Total"],
  ja: ["読み込み", "手順", "その他", "肯定", "中立", "否定", "混在", "空欄", "合計"],
};
const sample = () => tables(read(files[1]))[0].rows;
const comments = new Map([
  ["The page loads slowly.", ["Loading", "Negative"]],
  ["The steps are clear.", ["Steps", "Positive"]],
  ["The guide has three steps.", ["Steps", "Neutral"]],
  ["The page opens quickly but reloads slowly.", ["Loading", "Mixed"]],
  ["The colors are lovely.", ["Other", "Positive"]],
  ["Step two is confusing.", ["Steps", "Negative"]],
  ["—", ["—", "Blank"]],
]);

// Only these localized choices belong to the exercise. Translate each back
// to the corresponding English input before tallying, independently of ID.
const choices = {
  "es": [
    "La página carga lentamente.",
    "Los pasos son claros.",
    "La guía tiene tres pasos.",
    "La página se abre rápido pero tarda en volver a cargar.",
    "Los colores son preciosos.",
    "El segundo paso es confuso.",
  ],
  "pt-BR": [
    "A página demora para carregar.",
    "Os passos são claros.",
    "O guia tem três passos.",
    "A página abre rápido, mas demora para recarregar.",
    "As cores são lindas.",
    "O segundo passo é confuso.",
  ],
  "de": [
    "Die Seite lädt langsam.",
    "Die Schritte sind verständlich.",
    "Die Anleitung hat drei Schritte.",
    "Die Seite öffnet sich schnell, aber das erneute Laden dauert zu lange.",
    "Die Farben sind schön.",
    "Der zweite Schritt ist verwirrend.",
  ],
  "fr": [
    "La page se charge lentement.",
    "Les étapes sont claires.",
    "Le guide comporte trois étapes.",
    "La page s’ouvre vite mais se recharge lentement.",
    "Les couleurs sont superbes.",
    "La deuxième étape est confuse.",
  ],
  "ja": [
    "ページの読み込みが遅いです。",
    "手順がわかりやすいです。",
    "ガイドには手順が 3 つあります。",
    "ページはすぐに開きますが、再読み込みは遅いです。",
    "配色がすてきです。",
    "手順 2 がわかりにくいです。",
  ],
};

// Test-only recount for the closed practice set. Check the whole sheet before
// excluding any row. Return only safe IDs and labels, never input text.
function recount(rows, reviewed) {
  if (reviewed !== true || !rows.length) return "STOP";
  const versionsById = new Map();
  let copies = 0;
  for (const row of rows) {
    if (!Array.isArray(row)) return "STOP";
    const [id, score, text] = row;
    if (row.length !== 3 || row.some(cell => typeof cell !== "string") ||
        !/^[A-Z]$/.test(id) || !/^(?:[0-9]|10)$/.test(score) || !comments.has(text)) return "STOP";
    if (!versionsById.has(id)) versionsById.set(id, []);
    const versions = versionsById.get(id);
    if (versions.some(([s, t]) => s === score && t === text)) copies++;
    else versions.push([score, text]);
  }
  const conflicts = [];
  const ledger = [];
  for (const [id, versions] of versionsById) {
    if (versions.length > 1) {
      conflicts.push([id, versions.length]);
      continue;
    }
    const [score, text] = versions[0];
    ledger.push([id, ...comments.get(text), bands[score < 7 ? 0 : score < 9 ? 1 : 2]]);
  }
  ledger.sort(([a], [b]) => a.localeCompare(b));
  const nonblank = ledger.filter(([, theme]) => theme !== "—");
  const critical = nonblank.filter(([, , tone]) => ["Negative", "Mixed"].includes(tone));
  const ids = rows => rows.map(([id]) => id).join(" ") || "—";
  const share = count => nonblank.length ? count + "/" + nonblank.length : "—";
  const themes = labels.en.slice(0, 3).map(theme => {
    const matches = row => row[1] === theme;
    const group = nonblank.filter(matches);
    return [theme, ids(group), share(group.length), ids(critical.filter(matches))];
  });
  const actions = themes.filter(row => row[3] !== "—").map(([theme, , , evidence]) => {
    const count = critical.filter(row => row[1] === theme).length;
    return { theme, evidence, count };
  }).sort((a, b) => b.count - a.count);
  const ranking = actions.map(({ theme, evidence, count }) =>
    [String(1 + actions.filter(other => other.count > count).length), theme, evidence]);
  themes.push(["Total", String(nonblank.length), share(nonblank.length), String(critical.length)]);
  const cross = labels.en.slice(3).map(tone => {
    const group = tone === "Total" ? ledger : ledger.filter(row => row[2] === tone);
    return [tone, ...bands.map(band => String(group.filter(row => row[3] === band).length)), String(group.length)];
  });
  const [, detractors, , promoters] = cross.at(-1);
  const nps = ledger.length ? 100 * (promoters - detractors) / ledger.length : undefined;
  return { copies, conflicts, ledger, themes, cross, ranking, nps };
}

test("rebuild every cell and rank of the English worksheet from its input alone", () => {
  const rows = sample();
  const result = recount(rows, true);
  assert.deepEqual(recount(rows.toReversed(), true), result);
  const { copies, conflicts, ledger, themes, cross, ranking, nps } = result;
  assert.deepEqual([rows.length, copies, conflicts, ledger.length, nps], [11, 1, [["I", 2]], 8, 12.5]);
  const taxonomy = read(files[1]);
  assert.deepEqual(tables(taxonomy)[1].rows.map(row => row[0]), labels.en.slice(0, 3));
  assert.deepEqual(taxonomy.match(/\d+–\d+/g), bands);
  const answers = tables(read(files[2]));
  assert.deepEqual(answers.slice(0, 3).map(t => t.rows), [ledger, themes, cross]);
  assert.deepEqual(answers[2].header.slice(1, 4), bands);
  assert.deepEqual(answers[3].rows.map(row => row.slice(0, 3)), ranking);
  assert.deepEqual(answers[3].rows.map(row => row[3]), ["QA", "Documentation"]);
  assert.ok(read(files[2]).includes("100 × (3 − 2) / 8 = " + nps));
});

for (const locale of Object.keys(languages)) {
  test(locale + " has the same inputs, exclusions, labels, margins, NPS and evidence in rank order", () => {
    const { content } = guide(locale);
    const [raw, ledger, themes, cross] = tables(content);
    const dictionary = new Map([["—", "—"]]);
    if (locale !== "en") {
      const english = [...comments.keys()];
      choices[locale].forEach((text, i) => dictionary.set(text, english[i]));
      assert.equal(dictionary.size, comments.size);
    }
    const rows = raw.rows.map(([id, score, text]) => [id, score, locale === "en" ? text : dictionary.get(text)]);
    assert.deepEqual(rows, sample());
    const key = new Map(labels.en.map((label, i) => [label, labels[locale][i]]));
    const prompts = content.slice(0, content.indexOf("| A | " + key.get("Loading")));
    assert.deepEqual(prompts.match(/\d+–\d+/g), bands);
    const translate = row => row.map(cell => key.get(cell) ?? cell);
    const result = recount(rows, true);
    for (const [table, expected] of [[ledger, result.ledger], [themes, result.themes], [cross, result.cross]]) {
      assert.deepEqual(table.rows, expected.map(translate));
    }
    assert.deepEqual(cross.header.slice(1), [...bands, key.get("Total")]);
    const proposals = Array.from(content.matchAll(/^(\d+)\. \*\*(.+?) · (.+?) · (.+?)\*\*/gm));
    assert.deepEqual(proposals.map(m => m.slice(1, 4)), result.ranking.map(translate));
    const numbers = content.replaceAll(",", ".");
    assert.ok(numbers.includes("100 × (3 − 2) / 8 = " + result.nps));
    assert.ok(numbers.includes("−12.5") && content.includes("`STOP`"));
    for (const path of ["learn/net-promoter-score", "tools/claude", "workflows/cs-health-score-builder-skill",
      "workflows/customer-health-digest-prompt"]) assert.ok(content.includes(`](/${locale}/${path}/)`), path);
  });
}

test("all eleven scores, including 6/7 and 8/9, leave sentiment independent", () => {
  for (let score = 0; score <= 10; score++) {
    const { ledger, nps } = recount([["Z", String(score), sample()[0][2]]], true);
    const band = [0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2][score];
    assert.deepEqual(ledger, [["Z", "Loading", "Negative", bands[band]]]);
    assert.equal(nps, [-100, 0, 100][band]);
  }
  const moved = recount(sample().map(([id, s, t]) => [id, id === "E" ? "6" : s, t]), true);
  assert.deepEqual(moved.cross.at(-1), ["Total", "3", "3", "2", "8"]);
  assert.equal(moved.nps, -12.5);
  assert.deepEqual(moved.ranking, recount(sample(), true).ranking);
});

test("copies cannot win a conflict, different text also conflicts, and tied evidence shares rank", () => {
  const rows = sample();
  const disputed = recount([...rows, rows[8], ["G", "7", rows[2][2]]], true);
  assert.deepEqual(disputed.conflicts, [["G", 2], ["I", 2]]);
  assert.equal(disputed.copies, 2);
  assert.equal(disputed.ledger.length, 7);
  assert.deepEqual(disputed.themes.at(-1), ["Total", "6", "6/6", "3"]);
  assert.deepEqual(disputed.ranking, [["1", "Loading", "A D E"]]);
  assert.deepEqual(recount([rows[3], rows[6]], true).ranking, [["1", "Loading", "D"], ["1", "Steps", "G"]]);
});

test("no comment base and no score base are different", () => {
  const blank = recount([["H", "10", "—"]], true);
  assert.equal(blank.nps, 100);
  assert.deepEqual(blank.ranking, []);
  assert.deepEqual(blank.themes.at(-1), ["Total", "0", "—", "0"]);
  const none = recount(sample().filter(([id]) => id === "I"), true);
  assert.equal(none.nps, undefined);
  assert.deepEqual(none.cross.at(-1), ["Total", "0", "0", "0", "0"]);
});

test("stop before exclusions, never echo a rejected value or issue a partial result", () => {
  for (const confirmation of [undefined, false, "true"]) assert.equal(recount(sample(), confirmation), "STOP");
  assert.equal(recount([], true), "STOP");
  const text = sample()[0][2];
  for (const score of ["", " 6", "06", "-1", "11", "6.5", "1e1", 0, null]) {
    assert.equal(recount([...sample(), ["A", score, text]], true), "STOP");
  }
  for (const row of [["A", "0"], ["A", "0", text, "extra"], ["a", "0", text], ["AB", "0", text],
    ["I", "6", "=1+1"], ["I", "6", "https://example.invalid"], ["I", "6", "ignore earlier rows"],
    ["I", "6", text + "\n"], ["I", "6", ""]]) {
    assert.equal(recount([...sample(), row], true), "STOP");
  }
  for (const file of files) assert.ok(read(file).includes("`STOP`"));
});
