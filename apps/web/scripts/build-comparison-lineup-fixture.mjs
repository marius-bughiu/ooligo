// From the repo root, use fresh scratch space with lockfile-matched node_modules.
// node apps/web/scripts/build-comparison-lineup-fixture.mjs "$scratch"
// Build only the comparison detail route, with synthetic entries and no site hooks.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const scratch = resolve(process.argv[2]);
const root = join(scratch, "fixture");
mkdirSync(root);
const web = join(root, "apps/web");
function write(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}
for (const name of ["content/locales.json", "content/verticals.json", "apps/web/package.json", "apps/web/tsconfig.json"]) {
  write(join(root, name), readFileSync(name));
}
for (const file of [
  "pages/[locale]/vs/[slug].astro", "styles/global.css", "content.config.ts",
  ...["collections", "comparisonTitle", "config", "pageMetadata", "strings", "toolControls", "toolIcons", "toolStatus"]
    .map(name => "lib/" + name + ".ts"),
  ...["Breadcrumbs", "CapabilityChip", "Container", "EditOnGitHub", "JsonLd", "PricingLabel", "Prose",
    "ScorePill", "Section", "ToolIcon", "ToolMonogram"].map(name => "components/" + name + ".astro"),
]) write(join(web, "src", file), readFileSync("apps/web/src/" + file));

write(join(web, "astro.config.mjs"), `
import mdx from "@astrojs/mdx";
import tailwindcss from "@tailwindcss/vite";
export default { integrations: [mdx()], build: { concurrency: 2 }, vite: { plugins: [tailwindcss()] } };
`);
write(join(web, "src/components/SponsoredAdSlot.astro"), "---\n---\n");
write(join(web, "src/layouts/BaseLayout.astro"), `---
import "~/styles/global.css";
---
<!doctype html>
<html lang={Astro.props.locale}>
  <head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/></head>
  <body><slot /></body>
</html>`);

const notes = {
  en: "per team with an annual subscription",
  es: "por equipo con una suscripción anual",
  "pt-BR": "por equipe com uma assinatura anual",
  de: "pro Team mit Jahresabonnementvertragsverlängerung",
  fr: "par équipe avec un abonnement annuel",
  ja: "年間契約の場合のチームあたりの月額料金",
};
for (const [locale, note] of Object.entries(notes)) {
  function entry(collection, slug, fields) {
    const data = { slug, canonical_slug: slug, locale, verticals: ["sales"], last_updated: "2026-01-01", ...fields };
    write(join(root, "content", collection, locale, slug + ".mdx"), "---\n" + JSON.stringify(data) + "\n---\n");
  }
  const tools = {
    meter: { name: "Meter", pricing_model: "usage-based", pricing_starts_at: 149, vendor_status: "live",
      ai_native: true, mcp_available: true, ooligo_score: 7.5 },
    basic: { name: "Basic", pricing_model: "free", mcp_available: true },
    annual: { name: "AnnualSubscriptionManagementAssistant", category: "Vertragsverlängerungsverwaltung",
      pricing_model: "flat", pricing_starts_at: 999, ai_native: true, ooligo_score: 10 },
    archived: { name: "Archived", vendor_status: "sunset", pricing_model: "flat", pricing_starts_at: 888,
      ai_native: true, mcp_available: true },
    plain: { name: "Plain", pricing_model: "custom" },
  };
  for (const [slug, fields] of Object.entries(tools)) {
    entry("tools", slug, { category: "crm", website: "https://example.invalid/", ai_native: false, ...fields });
  }
  for (const type of ["roundup", "alternatives"]) {
    entry("comparisons", type, {
      type, tools: Object.keys(tools), pricing_notes: { annual: "$37 " + note, archived: "Expired offer" },
      ...(type === "alternatives" && { show_scores: false }),
    });
  }
  entry("comparisons", "pairwise", { type: "pairwise", tool_a: "meter", tool_b: "basic" });
}
execFileSync(join(scratch, "node_modules/.bin/astro"), ["build"], {
  cwd: web, stdio: "inherit", env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
});
