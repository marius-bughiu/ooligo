import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import matter from "gray-matter";

const slug = "customer-health-digest-prompt";
const file = `/artifacts/${slug}/${slug}.md`;
const locales = {
  en: [/fictional/i, /more than 5 points/, /no pairs/, ["Green", "Yellow", "Red"]],
  es: [/fictici/, /más de 5 puntos/, /no hay pares/, ["Verde", "Amarillo", "Rojo"]],
  "pt-BR": [/fictíci/, /mais de 5 pontos/, /Sem pares/, ["Verde", "Amarelo", "Vermelho"]],
  de: [/fiktiv/, /mehr als 5 Punkte/, /keine Paare/, ["Grün", "Gelb", "Rot"]],
  fr: [/fictif/, /plus de 5 points/, /Sans paire/, ["Vert", "Jaune", "Rouge"]],
  ja: [/架空/, /5 ポイントを超え/, /比較できる行がなければ/, ["緑", "黄", "赤"]],
};

for (const [locale, [fictional, threshold, noHistory, colors]] of Object.entries(locales)) {
  const path = new URL(`../content/workflows/${locale}/${slug}.mdx`, import.meta.url);
  const { data, content } = matter(readFileSync(path, "utf8"));
  const blocks = content.match(/(?:^>.*\n)+/gm) ?? [];
  const [prompt] = blocks;

  test(`${locale} weekly digest can be copied as one localized prompt`, () => {
    assert.equal(blocks.length, 1, "expected one inline prompt");
    assert.match(prompt, fictional);
    const rules = prompt.replace(/^> F-.*$/gm, "");
    assert.match(rules, threshold);
    assert.match(rules, noHistory);
    assert.match(rules, /−/);
    assert.match(rules, /\b3\b.*ID|ID.*\b3\b/);
    const [green, yellow, red] = colors;
    assert.match(rules, new RegExp(`${green}.*75–100.*${yellow}.*50–74.*${red}.*0–49`));
    assert.equal(data.locale, locale);
    assert.equal(data.slug, slug);
    assert.equal(data.canonical_slug, slug);
    assert.equal(data.artifact_type, "prompt");
    assert.equal(data.human_tested, false);
    assert.equal(data.time_to_setup, undefined);
    assert.doesNotMatch(content.replaceAll(file, ""), /column-manifest\.md|prompt\.md|\/artifacts\/|\.zip\b/i);
    assert.ok(content.includes(`](/${locale}/workflows/customer-health-score-n8n/)`));
    assert.ok(content.includes(`](/${locale}/tools/churnzero/)`));
    assert.ok(content.includes(`](${file})`));
    if (locale === "en") {
      const markdown = new URL(`../apps/web/public${file}`, import.meta.url);
      assert.equal(readFileSync(markdown, "utf8"), prompt.replace(/^> ?/gm, ""));
    }
  });

  test(`${locale} weekly results follow the scores, crossings and Monday priorities`, () => {
    assert.ok(prompt, "missing rows and rules");
    const result = content.slice(content.indexOf(prompt) + prompt.length).replaceAll("\u00a0", " ");
    const date = prompt.match(/\d{4}-\d\d-\d\d/)?.[0];
    assert.ok(date, "missing snapshot date");
    const band = score => colors[score >= 75 ? 0 : score >= 50 ? 1 : 2];
    const pattern = /^> (F-\d+) · (\d+|—)\s→\s(\d+) · (\d+)$/gm;
    const rows = [...prompt.matchAll(pattern)].map(([, id, before, now, days]) => ({
      id, previous: before === "—" ? null : Number(before), current: Number(now), days: Number(days),
    }));
    assert.equal(rows.length, 7);
    assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
    const tally = colors.map(color => `${color} ${rows.filter(r => band(r.current) === color).length}`);
    assert.ok(result.includes([date, ...tally].join(" · ")), "dated tally including unpaired scores");

    const paired = rows.filter(r => r.previous !== null)
      .map(r => ({ ...r, delta: r.current - r.previous }));
    const byId = (a, b) => a.id.localeCompare(b.id);
    const movers = paired.filter(r => Math.abs(r.delta) > 5)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || byId(a, b));
    const crossings = paired.filter(r => band(r.previous) !== band(r.current)).sort(byId);
    const signed = n => n > 0 ? `+${n}` : `−${-n}`;
    const scores = r => `${r.id} · ${r.previous} → ${r.current} · ${signed(r.delta)}`;
    const crossing = r => `${r.id} · ${band(r.previous)} → ${band(r.current)} · ${signed(r.delta)}`;
    const entries = [...result.matchAll(/^- (F-.*)$/gm)].map(m => m[1]);
    assert.deepEqual(entries, [...movers.map(scores), ...crossings.map(crossing)]);
    assert.deepEqual(rows.filter(r => r.previous === null).map(r => [r.id, r.current]), [["F-40", 42]]);
    assert.match(result, /F-40.*42.*6/);

    // Prioritize new reds even below the mover cutoff. Never rank by current score.
    const newRed = r => r.previous >= 50 && r.current < 50;
    const rank = pairs => pairs.filter(r => newRed(r) || r.delta < -5)
      .sort((a, b) => Number(newRed(b)) - Number(newRed(a)) || a.delta - b.delta
        || a.days - b.days || byId(a, b)).slice(0, 3);
    const priorities = rank(paired);
    const actions = [...result.matchAll(/^\*\*(\d+\. F-.*?)\*\*(.*)$/gm)];
    assert.deepEqual(actions.map(m => m[1]), priorities.map((r, i) => `${i + 1}. ${scores(r)}`));
    for (const [i, action] of actions.entries()) {
      assert.match(action[2], /\p{L}/u);
      if (!newRed(priorities[i])) assert.match(action[2], new RegExp(`\\b${priorities[i].days}\\b`));
    }
    // The worked variation moves F-02 from exactly five points down to a new red.
    const edge = paired.find(r => r.id === "F-02");
    assert.equal(edge.current, 50);
    assert.equal(edge.delta, -5);
    const changed = paired.map(r => r === edge ? { ...r, current: 49, delta: 49 - r.previous } : r);
    assert.deepEqual(rank(changed).map(r => r.id), ["F-02", "F-31", "F-24"]);
    assert.match(result, /F-02.*50 − 55 = −5.*F-02.*−6.*F-31/);
    assert.match(result, /7 .*ID/);
  });
}
