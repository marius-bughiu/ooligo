import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import matter from "gray-matter";
import { prioritizeLinks, selectStarterTools, selectToolBundle, selectToolLinks, selectVerticalLinks, TOOL_LINKS, VERTICAL_LINKS } from "./relatedLinks";
import { historicalProfile, sunsetStatus } from "./toolStatus";
import { toolPageTitle } from "./pageMetadata";
import { workflowZipUrl } from "./workflowBundle";

type Data = Parameters<typeof selectToolLinks>[1] & { ooligo_score?: number | null };
type Entry = { data: Data };
const root = fileURLToPath(new URL("../../../..", import.meta.url));
const locales = ["en", "es", "pt-BR", "de", "fr", "ja"] as const;
const kinds = ["tools", "workflows", "comparisons", "learn"] as const;
const catalog = Object.fromEntries(kinds.map(kind => [kind, locales.flatMap(locale => {
  return readdirSync(`${root}/content/${kind}/${locale}`).filter(file => file.endsWith(".mdx")).map(file => ({
    data: matter(readFileSync(`${root}/content/${kind}/${locale}/${file}`, "utf8")).data as Data,
  }));
})])) as Record<typeof kinds[number], Entry[]>;
const verticals: { slug: string; starter_tools: string[] }[] = JSON.parse(readFileSync(`${root}/content/verticals.json`, "utf8")).verticals;
const slugs = (entries: readonly Entry[]) => entries.map(entry => entry.data.slug);
const reversed = Object.fromEntries(kinds.map(kind => [kind, [...catalog[kind]].reverse()])) as typeof catalog;

test("every workflow tool resolves in the workflow's locale", () => {
  const tools = new Set(catalog.tools.map(({ data }) => `${data.locale}/${data.slug}`));
  const missing: string[] = [];
  for (const { data } of catalog.workflows) {
    for (const slug of data.tools_used ?? []) {
      if (!tools.has(`${data.locale}/${slug}`)) missing.push(`${data.locale}/${data.slug} -> ${slug}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("starter stacks skip sunset, untranslated and duplicate entries before the homepage limit", () => {
  const tool = (slug: string, vendor_status?: string, locale = "en") => ({ data: { slug, locale, vendor_status } });
  const entries = [tool("archived", "sunset"), tool("acquired", "acquired"), tool("live"), tool("local", "active", "de")];
  const picks = selectStarterTools(entries, "en", ["archived", "missing", "local", "acquired", "acquired", "live"]);
  assert.deepEqual(slugs(picks.slice(0, 2)), ["acquired", "live"]);
  for (const locale of locales) for (const vertical of verticals) {
    const stack = selectStarterTools(catalog.tools, locale, vertical.starter_tools);
    assert.deepEqual(slugs(stack), vertical.starter_tools, `${locale}/${vertical.slug}`);
    assert.equal(stack.slice(0, 6).length, 6);
    if (vertical.slug === "legal-ops") {
      assert.ok(slugs(stack.slice(0, 6)).includes("thomson-reuters-cocounsel"));
      assert.ok(!slugs(stack).includes("casetext"));
    }
  }
});

test("historical tools retain localized context and point only to translated catalog entries", () => {
  type Tool = Data & { name: string; superseded_by?: string };
  const tools = catalog.tools as { data: Tool }[];
  const destinations: Record<string, string | undefined> = {
    casetext: "thomson-reuters-cocounsel", delighted: "qualtrics", drift: "1mind", fetcher: "juicebox",
    koala: "common-room", lawgeex: "legalon", "oracle-taleo": undefined, plum: "phenom",
  };
  const labels = new Set<string>();
  for (const locale of locales) {
    for (const [slug, target] of Object.entries(destinations)) {
      const { data } = tools.find(t => t.data.slug === slug && t.data.locale === locale)!;
      const profile = historicalProfile(data, locale, tools);
      assert.ok(profile, `${locale}/${slug}`);
      labels.add(profile.label);
      assert.equal(profile.link?.href, target && `/${locale}/tools/${target}/`);
      assert.ok(toolPageTitle({ name: data.name, locale }, profile.status).includes(profile.status));
      if (locale === "en" && target) assert.equal(profile.link?.label,
        ["casetext", "drift"].includes(slug) ? "Successor" : "Alternative to compare");
      if (locale === "en" && !target) assert.equal(profile.status, "Closed to new customers");
      assert.ok(selectToolLinks(catalog, data).alternatives.every(t => !sunsetStatus(t.data, locale)));
    }
  }
  assert.equal(labels.size, locales.length);
});

test("Lavender points to the acquirer without offering Coach or claiming a replacement", () => {
  type Tool = Data & {
    name: string;
    pricing_url?: string;
    pricing_starts_at?: number | null;
    ooligo_score_breakdown?: unknown;
  };
  const tools = catalog.tools as { data: Tool }[];
  const labels = new Set<string>();
  for (const locale of locales) {
    const { data } = tools.find(t => t.data.slug === "lavender" && t.data.locale === locale)!;
    const profile = historicalProfile(data, locale, tools);
    assert.ok(profile?.link, locale);
    assert.match(profile.status, /2026/);
    assert.equal(profile.link.href, `/${locale}/tools/zoominfo/`);
    labels.add(profile.link.label);
    if (locale === "en") assert.equal(profile.link.label, "Acquired by");
    assert.equal(data.ooligo_score, undefined);
    assert.equal(data.ooligo_score_breakdown, undefined);
    assert.equal(data.pricing_url, undefined);
    assert.equal(data.pricing_starts_at, null);
    const regie = tools.find(t => t.data.slug === "regie-ai" && t.data.locale === locale)!;
    assert.ok(!slugs(selectToolLinks(catalog, regie.data).alternatives).includes("lavender"));
  }
  assert.equal(labels.size, locales.length);
});

test("never guess a successor or treat an acquisition as a shutdown", () => {
  const tool = { locale: "en", slug: "casetext", name: "Old", vendor_status: "sunset", superseded_by: "next" };
  const next = { slug: "next", locale: "en", name: "Different tool" };
  assert.equal(historicalProfile({ ...tool, vendor_status: "acquired" }, "en", []), undefined);
  assert.equal(historicalProfile(tool, "en", [{ data: next }])?.link?.label, "Alternative to compare");
  assert.equal(historicalProfile(tool, "en", [
    { data: { ...next, locale: "es" } }, { data: { ...next, vendor_status: "sunset" } },
  ])?.link, undefined);
  assert.equal(historicalProfile({ ...tool, superseded_by: tool.slug }, "en", [{ data: { ...next, slug: tool.slug } }])?.link, undefined);
});

test("all four verticals have intentional, existing selections in each destination locale", () => {
  assert.deepEqual(Object.keys(VERTICAL_LINKS).sort(), verticals.map(vertical => vertical.slug).sort());
  for (const locale of locales) for (const vertical of verticals) {
    const selected = selectVerticalLinks(catalog, locale, vertical.slug, vertical.starter_tools);
    assert.ok(selected.tools.every(t => !sunsetStatus(t.data, locale)));
    const expectedCounts = { tools: 6, workflows: 6, comparisons: 4, learn: 4 };
    for (const kind of kinds) {
      assert.equal(selected[kind].length, expectedCounts[kind]);
      assert.equal(new Set(slugs(selected[kind])).size, selected[kind].length);
      for (const entry of selected[kind]) {
        assert.equal(entry.data.locale, locale);
        assert.ok(entry.data.verticals?.includes(vertical.slug), `${vertical.slug}: ${entry.data.slug}`);
      }
      // Curated references must not silently disappear due to a typo or missing translation.
      for (const slug of VERTICAL_LINKS[vertical.slug]![kind]) assert.ok(selected[kind].some(entry => entry.data.slug === slug), `${locale}/${kind}/${slug}`);
    }
    for (const entry of selected.workflows) assert.ok(existsSync(`${root}/apps/web/public/artifacts/${entry.data.slug}`));
    assert.deepEqual(selected, selectVerticalLinks(reversed, locale, vertical.slug, vertical.starter_tools));
  }
});

test("unscored enrichment tools and their next-step guides appear on all RevOps hubs", () => {
  const unscored = { ...catalog, tools: catalog.tools.map(entry => ["clay", "apollo", "claude"].includes(entry.data.slug)
    ? { ...entry, data: { ...entry.data, ooligo_score: undefined } } : entry) };
  for (const locale of locales) {
    const selected = selectVerticalLinks(unscored, locale, "revops", []);
    for (const slug of ["clay", "apollo", "claude"]) {
      const tool = selected.tools.find(entry => entry.data.slug === slug);
      assert.ok(tool, `${locale}: ${slug}`);
      assert.equal(tool.data.ooligo_score == null, true);
    }
    assert.equal(selected.workflows[0]?.data.slug, "lead-enrichment-clay-claude");
    assert.equal(selected.comparisons[0]?.data.slug, "clay-vs-apollo");
    assert.equal(selected.learn[0]?.data.slug, "data-enrichment-strategies");
  }
});

test("Clay, Apollo and Claude preserve the enrichment path and only link translated targets", () => {
  for (const locale of locales) for (const slug of Object.keys(TOOL_LINKS)) {
    const tool = catalog.tools.find(entry => entry.data.locale === locale && entry.data.slug === slug)!;
    const selected = selectToolLinks(catalog, tool.data);
    assert.equal(selected.workflows[0]?.data.slug, "lead-enrichment-clay-claude");
    assert.equal(selected.learn[0]?.data.slug, "data-enrichment-strategies");
    for (const [kind, entries] of Object.entries(selected)) {
      assert.ok(entries.every(entry => entry.data.locale === locale));
      for (const preferred of TOOL_LINKS[slug]![kind as keyof typeof selected]) assert.ok(entries.some(entry => entry.data.slug === preferred), `${locale}/${slug}: ${preferred}`);
    }
    assert.ok(!selected.alternatives.some(entry => entry.data.slug === slug));
    assert.deepEqual(selected, selectToolLinks(reversed, tool.data));
  }
});

test("a missing curated translation is replaced within the same locale and vertical", () => {
  const fewer = { ...catalog, workflows: catalog.workflows.filter(entry => !(entry.data.locale === "ja" && entry.data.slug === "lead-enrichment-clay-claude")) };
  const selected = selectVerticalLinks(fewer, "ja", "revops", []);
  assert.equal(selected.workflows.length, 6);
  assert.ok(selected.workflows.every(entry => entry.data.locale === "ja" && entry.data.verticals?.includes("revops")));
  assert.ok(!selected.workflows.some(entry => entry.data.slug === "lead-enrichment-clay-claude"));
});

test("unlabeled alternatives exclude pre-launch and sunset tools before filling the three slots", () => {
  const tool = (slug: string, vendor_status?: string) => ({ data: { slug, locale: "en", category: "crm", vendor_status } });
  const target = tool("a-live", "live");
  const preview = tool("a-preview", "pre-launch");
  const input = {
    tools: [
      target, preview, tool("b-closed", "sunset"),
      tool("c-live", "live"), tool("d-acquired", "acquired"), tool("e-default"),
    ],
    comparisons: [], workflows: [], learn: [],
  };
  assert.deepEqual(slugs(selectToolLinks(input, target.data).alternatives), ["c-live", "d-acquired", "e-default"]);
  assert.deepEqual(slugs(selectToolLinks(input, preview.data).alternatives), ["a-live", "c-live", "d-acquired"]);
});

test("fallbacks prefer real relationships over alphabetical order and ignore quality scores", () => {
  const entry = (slug: string, extra: Partial<Data> = {}): Entry => ({ data: { slug, locale: "en", verticals: ["revops"], ...extra } });
  const tool = entry("target", { category: "crm" });
  const input = {
    tools: [tool, entry("a-unrelated", { category: "crm", ooligo_score: 10 }), entry("z-compared", { category: "crm" })],
    workflows: [entry("a-unrelated"), entry("use-target", { tools_used: ["target"] }), entry("foreign", { locale: "es", tools_used: ["target"] })],
    comparisons: [entry("direct", { type: "pairwise", tool_a: "target", tool_b: "z-compared" })],
    learn: [entry("a-related-tool", { related_tools: ["target"] }), entry("z-workflow-guide", { related_tools: ["target"], related_workflows: ["use-target"] }), entry("unrelated")],
  };
  const selected = selectToolLinks(input, tool.data);
  assert.equal(selected.alternatives[0]?.data.slug, "z-compared");
  assert.deepEqual(slugs(selected.workflows), ["use-target"]);
  assert.deepEqual(slugs(selected.learn), ["z-workflow-guide", "a-related-tool"]);
  assert.deepEqual(slugs(input.tools), ["target", "a-unrelated", "z-compared"]);
  assert.deepEqual(slugs(prioritizeLinks([entry("z"), entry("a"), entry("a")], { locale: "en", limit: 3 })), ["a", "z"]);
});

test("the header offers one local bundle for this tool and preserves editorial paths", () => {
  const tool = { data: { slug: "crm", locale: "fr" } };
  const entry = (slug: string, locale = "fr", target = "crm") =>
    ({ data: { slug, locale, tools_used: [target] } });
  const others = [entry("untranslated", "en"), entry("alternative", "fr", "other"), entry("guide")];
  const available = (slug: string) => slug !== "guide";
  assert.equal(selectToolBundle(tool, others, available), undefined);
  const featured = entry("first");
  const options = [...others, featured, entry("second")];
  assert.equal(selectToolBundle(tool, options, available), featured);
  assert.equal(selectToolBundle({ ...tool, body: "[Guide](/fr/workflows/guide/)" }, options, available), undefined);
});

test("bundle links need both a source directory and a generated nonempty ZIP", t => {
  const base = mkdtempSync(join(tmpdir(), "workflow-files-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const dir = join(base, "public", "artifacts");
  mkdirSync(dir, { recursive: true });
  const zip = join(dir, "demo.zip");
  writeFileSync(zip, "stale");
  assert.equal(workflowZipUrl("demo", base), undefined);
  mkdirSync(join(dir, "demo"));
  assert.equal(workflowZipUrl("demo", base), undefined);
  writeFileSync(join(dir, "demo", "README.md"), "Instructions");
  rmSync(zip);
  assert.equal(workflowZipUrl("demo", base), undefined);
  writeFileSync(zip, "");
  assert.equal(workflowZipUrl("demo", base), undefined);
  writeFileSync(zip, "fixture");
  assert.equal(workflowZipUrl("demo", base), "/artifacts/demo.zip");
});

test("automatic tool clusters retain distinct identities and all detail rails stay locale-safe", () => {
  for (const tool of catalog.tools) {
    const selected = selectToolLinks(catalog, tool.data);
    for (const entries of Object.values(selected)) {
      assert.ok(entries.every(entry => entry.data.locale === tool.data.locale));
      assert.equal(new Set(slugs(entries)).size, entries.length);
    }
    assert.ok(!selected.alternatives.some(entry => entry.data.slug === tool.data.slug));
  }
  for (const locale of locales) {
    const tool = catalog.tools.find(entry => entry.data.slug === "claude-for-legal" && entry.data.locale === locale)!;
    assert.ok(selectToolLinks(catalog, tool.data).comparisons.some(entry => entry.data.slug === "claude-for-legal-vs-harvey"));
    const general = catalog.tools.find(entry => entry.data.slug === "claude" && entry.data.locale === locale)!;
    assert.ok(!selectToolLinks(catalog, general.data).comparisons.some(entry => entry.data.slug === "claude-for-legal-vs-harvey"));
  }
});
