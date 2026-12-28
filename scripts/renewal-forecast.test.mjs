import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import matter from "gray-matter";

const slug = "renewal-forecast-skill";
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
    const obsolete = /SKILL\.md|\/artifacts\/|\.claude\/|references\/|forecast_renewals|CHURNZERO_\w+_KEY|SUPPORT_SOURCE|\.zip\b/i;
    assert.doesNotMatch(content, obsolete);
    assert.equal(data.artifact_type, "prompt");
    assert.equal(data.download_url, undefined);
    assert.equal(data.human_tested, false);
    for (const related of ["cs-renewal-playbook-skill", "churn-risk-summarizer-claude"]) {
      assert.ok(content.includes(`](/${locale}/workflows/${related}/)`), related);
    }

    // The entire exercise, including the input and rules, must copy as one quote.
    const [prompt] = content.match(/(?:^>.*\n)+/gm) ?? [];
    assert.ok(prompt, "missing prompt");
    assert.match(prompt, fictional);
    assert.match(prompt, contactRule);
    assert.match(prompt, /30\s*%/);
    for (const band of bands) assert.ok(prompt.includes(band), band);

    // Recompute the review order directly from the three fictional rows.
    const row = /^> (K-\d+) · (\d{4}-\d\d-\d\d) · (\d+) · (\d+)\s→\s(\d+) · (\d+) · (\d+)$/gm;
    const rows = [...prompt.matchAll(row)];
    assert.equal(rows.length, 3);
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
    const tied = rank(accounts.map(a => a.id === "K-42" ? { ...a, days: 44 } : a));
    assert.deepEqual(tied.map(a => [a.id, a.score]), [["K-08", 1], ["K-42", 1], ["K-17", 0]]);
    assert.match(result, /^K-42 .*44.*K-08/m);
  });
}
