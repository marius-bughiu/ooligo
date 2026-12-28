import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import matter from "gray-matter";
import { locales } from "./config";
import { renderToolOg } from "./og";
import { preLaunchInfo } from "./toolStatus";
import { openingParagraph, pageDescription, toolOffer, toolPageTitle } from "./pageMetadata";

test("authored metadata takes precedence without changing product identity", () => {
  const tool = { name: "Clay", title: " Clay: enrichment costs and workflow fit ", locale: "en" };
  assert.equal(toolPageTitle(tool), "Clay: enrichment costs and workflow fit");
  assert.equal(tool.name, "Clay");
  assert.equal(pageDescription({ ...tool, description: " Authored summary. ", body: "Unrelated text." }), "Authored summary.");
});

test("tool title fallbacks use each locale", () => {
  const endings = { en: "pricing and features", es: "precios y funciones", "pt-BR": "preços e recursos", de: "Preise und Funktionen", fr: "tarifs et fonctionnalités", ja: "の料金と機能" };
  for (const [locale, ending] of Object.entries(endings)) {
    assert.ok(toolPageTitle({ name: "Example", locale }).endsWith(ending));
  }
});

test("historical tool images stay shareable across locales and omit stale offers", () => {
  const tool = {
    name: "Example", category: "crm", pricing_model: "flat", pricing_starts_at: 149,
    ai_native: true, ooligo_score: 9.5, vendor_status: "sunset",
  } as const;
  for (const [slug, status] of Object.entries({
    casetext: "Product discontinued", drift: "Being phased out", lavender: "Coach retirement · Dec 31, 2026",
    plum: "No longer sold separately", "oracle-taleo": "Closed to new customers",
  })) {
    const images = locales.map(({ code }) => renderToolOg({ ...tool, slug, locale: code }));
    assert.equal(new Set(images).size, 1, slug);
    assert.ok(images[0]!.includes(status));
    assert.doesNotMatch(images[0]!, /149|flat|AI-native|9\.5 \/ 10/);
  }
  const live = renderToolOg({ ...tool, slug: "example", locale: "fr", vendor_status: "live" });
  assert.match(live, /\$149\/mo · flat · AI-native/);
  assert.match(live, /9\.5 \/ 10/);
});

test("free and paid pre-launch offers carry the localized access restriction", () => {
  const description = "Accès limité aux équipes invitées.";
  const limited = { availability: "https://schema.org/LimitedAvailability", description };
  for (const [data, price] of [
    [{ pricing_model: "free" }, "0"],
    [{ pricing_model: "flat", pricing_starts_at: 23 }, "23"],
  ] as const) {
    const offer = { "@type": "Offer", price, priceCurrency: "USD" };
    assert.deepEqual(toolOffer({ ...data, vendor_status: "pre-launch" }, description), { ...offer, ...limited });
    assert.deepEqual(toolOffer({ ...data, vendor_status: "live" }, description), offer);
    assert.equal(toolOffer({ ...data, vendor_status: "sunset" }, description), undefined);
  }
  assert.equal(toolOffer({ pricing_model: "custom", vendor_status: "pre-launch" }, description), undefined);
});

test("founding access stays visible without a score or an unrestricted social offer", () => {
  const labels = new Set<string>();
  const images = locales.map(({ code }) => {
    const file = new URL(`../../../../content/tools/${code}/sagaris.mdx`, import.meta.url);
    const tool = matter(readFileSync(file, "utf8")).data as Parameters<typeof renderToolOg>[0];
    assert.equal(tool.locale, code);
    assert.equal(tool.vendor_status, "pre-launch");
    assert.equal(tool.ooligo_score, undefined);
    const access = preLaunchInfo(tool, code);
    assert.ok(access?.unit);
    labels.add(access.status);
    assert.equal(preLaunchInfo({ ...tool, slug: "other" }, code)?.unit, undefined);
    assert.equal(preLaunchInfo({ ...tool, vendor_status: "live" }, code), undefined);
    return renderToolOg(tool);
  });
  assert.equal(labels.size, locales.length);
  assert.equal(new Set(images).size, 1);
  assert.match(images[0]!, /Pre-launch · limited access · \$499\/mo · per founding seat/);
  assert.doesNotMatch(images[0]!, /\/ 10/);
});

test("descriptions select prose, skipping frontmatter, imports, notes, tables, lists and fences", () => {
  const body = '---\ntitle: Hidden\n---\n\nimport Card from "./Card.astro";\n\n# Heading\n\n> Editorial note that must never become a search description.\n\n| Name | Value |\n| --- | --- |\n\n- A list item that is not opening prose.\n\n```js\nconst secret = "Code must not become a description";\n````\n\n<Callout>Component content must not become metadata.</Callout>\n\n**Clay** checks [company data](https://example.com/docs_(company)) and keeps `crm_id` alongside _source evidence_ &amp; review decisions.\n\nAnother paragraph.';
  assert.equal(openingParagraph(body), "Clay checks company data and keeps crm_id alongside source evidence & review decisions.");
});

test("unclosed fences and MDX expressions never become metadata", () => {
  assert.equal(openingParagraph('~~~js\nCode without a closing fence should never become a description.'), undefined);
  assert.equal(openingParagraph('{dangerousExpression}\n\n<Widget />'), undefined);
  assert.equal(pageDescription({ body: "# A heading only", title: "CRM-Daten", locale: "de" }), "Informationen zu CRM-Daten auf ooligo.");
});

test("excerpts are bounded without cutting Latin words or Unicode characters", () => {
  const english = pageDescription({ body: "Evidence-based classification and review. ".repeat(12), title: "Example", locale: "en" });
  assert.ok(Array.from(english).length <= 160);
  assert.ok(english.endsWith("…"));
  assert.ok(!english.endsWith("classific…"));
  const japanese = pageDescription({ body: "根拠を確認してからデータを更新します。😀".repeat(12), title: "例", locale: "ja" });
  assert.equal(Array.from(japanese).length, 160);
  assert.doesNotMatch(japanese, /\p{Surrogate}/u);
});

test("real non-English pages retain their own opening prose and pilot descriptions", () => {
  const root = fileURLToPath(new URL("../../../..", import.meta.url));
  for (const locale of ["es", "pt-BR", "de", "fr", "ja"]) {
    const raw = readFileSync(`${root}/content/tools/${locale}/hubspot.mdx`, "utf8");
    const { data, content } = matter(raw);
    const description = pageDescription({ title: data.name, locale, body: content });
    assert.ok(openingParagraph(content)?.startsWith(description.replace(/…$/, "")));
    assert.ok(!description.includes("AI-native: yes"));
    const pilot = matter(readFileSync(`${root}/content/workflows/${locale}/lead-enrichment-clay-claude.mdx`, "utf8"));
    assert.equal(pageDescription({ title: pilot.data.title, locale, body: pilot.content, description: pilot.data.description }), pilot.data.description);
    const stack = matter(readFileSync(`${root}/content/stacks/${locale}/ai-sdr-stack.mdx`, "utf8"));
    const stackDescription = pageDescription({ ...stack.data, title: stack.data.title, locale, body: stack.content });
    assert.ok(openingParagraph(stack.content)?.startsWith(stackDescription.replace(/…$/, "")));
    assert.notEqual(stackDescription, stack.data.use_case);
  }
});

test("RevOps MCP workflow headings translate the action while preserving Claude and MCP", () => {
  const root = fileURLToPath(new URL("../../../../content/workflows/", import.meta.url));
  const read = (locale: string, file: string) => matter(readFileSync(`${root}${locale}/${file}`, "utf8")).data;
  for (const file of readdirSync(`${root}en`).filter((name) => name.endsWith(".mdx"))) {
    const source = read("en", file);
    if (source.artifact_type !== "mcp-server" || !source.verticals.includes("revops")) continue;
    // Product names can be identical. These headings describe an action in English.
    if (!/\b(?:from|into|to) Claude\b/.test(source.title)) continue;
    for (const { code } of locales) {
      if (code === "en") continue;
      const { title } = read(code, file);
      assert.notEqual(title.trim(), source.title.trim(), `${code}/${file} still uses the English title`);
      for (const term of ["Claude", "MCP"]) {
        if (source.title.includes(term)) assert.ok(title.includes(term), `${code}/${file} lost ${term}`);
      }
    }
  }
});

test("real Japanese inline emphasis is removed without losing literal asterisks", () => {
  const root = fileURLToPath(new URL("../../../..", import.meta.url));
  for (const path of ["tools/ja/influ2", "comparisons/ja/canny-vs-productboard", "learn/ja/ats-vs-recruiting-crm", "workflows/ja/interview-debrief-summary-skill"]) {
    const { data, content } = matter(readFileSync(`${root}/content/${path}.mdx`, "utf8"));
    const description = pageDescription({ title: data.title ?? data.name, locale: "ja", body: content });
    assert.doesNotMatch(description, /\*/);
  }
});

// Literal asterisks in German prose must survive. Inline fixtures, not the live
// articles they came from (tools/de/cargo, comparisons/de/hackerrank-vs-codesignal):
// scheduled refreshes rewrite those paragraphs, and when one did on 2026-12-05
// this test failed CI and Deploy for every later commit.
test("literal asterisks in German prose are kept", () => {
  const cargo = "Cargo ist eine GTM-Orchestrierungsplattform, bei der der Workspace ein Ordner mit TypeScript-Dateien ist. Jede Ressource ist ein `define*`-Aufruf: `defineModel` für eine Tabelle aus einem Konnektor.";
  assert.match(openingParagraph(cargo) ?? "", /define\*-Aufruf/);
  const hiring = "[HackerRank](/de/tools/hackerrank/) und [CodeSignal](/de/tools/codesignal/) besetzen denselben Punkt im technischen Hiring-Funnel — das Screening von Ingenieur*innen vor der Live-Interview-Runde.";
  assert.match(openingParagraph(hiring) ?? "", /Ingenieur\*innen/);
});
