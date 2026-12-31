// From the repo root, use a fresh scratch directory with a copy of the
// lockfile-matched node_modules. No site build hooks or published entries.
// node apps/web/scripts/build-tool-index-fixture.mjs "$scratch"
// Both check-tool-index.mjs and check-tool-return.mjs take "$scratch/fixture/apps/web/dist".
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const scratch = resolve(process.argv[2]);
const root = join(scratch, "fixture");
mkdirSync(root);
const web = join(root, "apps/web");
const { locales } = JSON.parse(readFileSync("content/locales.json", "utf8"));
function write(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}
for (const name of ["content/locales.json", "content/verticals.json", "apps/web/package.json", "apps/web/tsconfig.json"]) {
  write(join(root, name), readFileSync(name));
}
for (const file of [
  "pages/[locale]/tools/index.astro", "styles/global.css", "content.config.ts",
  ...["catalogSearch", "catalogTasks", "collections", "config", "strings", "toolControls",
    "toolIcons", "toolStatus"].map(key => "lib/" + key + ".ts"),
  ...["Header", "Wordmark", "Container", "Section", "EditOnGitHub", "EmptyState", "ToolCard",
    "ToolIcon", "ToolMonogram", "PricingLabel", "CapabilityChip", "ScorePill"].map(key => "components/" + key + ".astro"),
]) write(join(web, "src", file), readFileSync("apps/web/src/" + file));

write(join(web, "astro.config.mjs"), `
import mdx from "@astrojs/mdx";
import tailwindcss from "@tailwindcss/vite";
export default { integrations: [mdx()], build: { concurrency: 2 }, vite: { plugins: [tailwindcss()] } };
`);
write(join(web, "src/layouts/BaseLayout.astro"), `---
import "~/styles/global.css";
import Header from "~/components/Header.astro";
const { locale, pagePath } = Astro.props;
---
<!doctype html>
<html lang={locale}>
  <head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/></head>
  <body>
    <a class="skip-link" href="#main">Skip</a>
    <Header {locale} {pagePath} />
    <slot />
  </body>
</html>`);
write(join(web, "public/glyph.svg"), '<svg xmlns="http://www.w3.org/2000/svg"/>');
// Include the earlier partial matches and the single-result search from #213.
// Interleave 24 sample cards with non-matches so a row number cannot identify a tool.
for (const { code: locale } of locales) {
  const names = ["A Salesforce Assistant", "A Recruit CRM", "A Gem", "Gem", "Recruit CRM", "Salesforce", "Kernel", "SAGARIS"];
  for (let i = 0; i < 96; i++) names.push("Example " + String(i).padStart(2, "0"));
  for (const [i, name] of names.entries()) {
    const slug = name.toLowerCase().replaceAll(" ", "-");
    const data = {
      slug, canonical_slug: slug, locale, name, verticals: ["sales"],
      category: i >= 8 && i % 4 === 0 ? "sample" : i === 0 ? "ai-agent-platform" : "other",
      subcategories: name === "SAGARIS" ? ["parallel-dialer", "crm"] : ["meeting-scheduling"],
      pricing_model: "free", website: "https://example.invalid/", ai_native: true, last_updated: "2026-01-01",
    };
    write(join(root, "content/tools", locale, slug + ".mdx"), "---\n" + JSON.stringify(data) + "\n---\n");
  }
}
execFileSync(join(scratch, "node_modules/.bin/astro"), ["build"], {
  cwd: web, stdio: "inherit", env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
});
