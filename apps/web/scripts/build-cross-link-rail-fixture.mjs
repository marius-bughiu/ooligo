// From the repo root, use fresh scratch space with lockfile-matched node_modules.
// node apps/web/scripts/build-cross-link-rail-fixture.mjs "$scratch"
// Build only synthetic tool profiles. Omit site hooks, ads and third-party scripts.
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
  "pages/[locale]/tools/[slug].astro", "styles/global.css", "content.config.ts",
  ...["collections", "comparisonTitle", "config", "pageMetadata", "relatedLinks", "strings", "toolControls",
    "toolStatus", "workflowBundle"].map(name => "lib/" + name + ".ts"),
  ...["Breadcrumbs", "CapabilityChip", "Container", "CrossLinkRail", "EditOnGitHub", "JsonLd", "PricingLabel",
    "Prose", "ScoreBreakdownBars", "ScorePill", "Section", "SpecRow", "SpecTable", "VerticalTag"]
    .map(name => "components/" + name + ".astro"),
]) write(join(web, "src", file), readFileSync("apps/web/src/" + file));

write(join(web, "astro.config.mjs"), `
import mdx from "@astrojs/mdx";
import tailwindcss from "@tailwindcss/vite";
export default { integrations: [mdx()], build: { concurrency: 2 }, vite: { plugins: [tailwindcss()] } };
`);
write(join(web, "src/components/AdSlot.astro"), "---\n---\n");
write(join(web, "src/layouts/BaseLayout.astro"), `---
import "~/styles/global.css";
import Container from "~/components/Container.astro";
import CrossLinkRail from "~/components/CrossLinkRail.astro";
---
<!doctype html>
<html lang={Astro.props.locale}>
  <head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/></head>
  <body>
    <header style="position: sticky; top: 0; height: 64px; z-index: 50"></header>
    <slot />
    <Container>
      <CrossLinkRail heading="Related" headingId="related" links={[
        { label: "Renewals", href: "#renewals", meta: "Vertragsverlängerungsverwaltung" },
        { label: "CustomerRelationshipManagementAssistant", href: "#assistant" },
      ]} />
    </Container>
  </body>
</html>`);

const titles = {
  en: ["Compare customer management tools for ", "sales teams", "support teams"],
  es: ["Compara herramientas de gestión de clientes para ", "ventas", "soporte"],
  "pt-BR": ["Compare ferramentas de gestão de clientes para ", "vendas", "suporte"],
  de: ["Kundenbeziehungsmanagementsysteme für ", "Vertrieb", "Support"],
  fr: ["Comparatif des outils de gestion des clients pour ", "la vente", "le support"],
  ja: ["顧客管理ツールの機能と料金を比較する：", "営業部門向け", "サポート部門向け"],
};
write(join(root, "titles.json"), JSON.stringify(titles));
for (const [locale, [prefix, sales, support]] of Object.entries(titles)) {
  function entry(collection, slug, fields) {
    const data = { slug, canonical_slug: slug, locale, verticals: ["sales"], last_updated: "2026-01-01", ...fields };
    write(join(root, "content", collection, locale, slug + ".mdx"), "---\n" + JSON.stringify(data) + "\n---\n");
  }
  for (const name of ["Orbit", "Nova"]) {
    entry("tools", name.toLowerCase(), {
      name, category: "crm", pricing_model: "free", website: "https://example.invalid/", ai_native: false,
    });
  }
  for (const [slug, suffix] of [["sales", sales], ["support", support]]) {
    entry("comparisons", slug, { title: prefix + suffix, type: "roundup", tools: ["orbit", "nova"] });
  }
  entry("workflows", "renew", {
    title: "CustomerSubscriptionRenewalAssistant", artifact_type: "agent-template",
    tools_used: ["orbit"], roles: ["sales"], difficulty: "beginner",
  });
  entry("learn", "guide", {
    title: "Choosing a CRM", type: "how-to", related_tools: ["orbit"], target_questions: ["Which CRM?"],
  });
}
execFileSync(join(scratch, "node_modules/.bin/astro"), ["build"], {
  cwd: web, stdio: "inherit", env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
});
