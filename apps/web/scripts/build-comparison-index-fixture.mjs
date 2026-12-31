// From the repo root, use fresh scratch space with lockfile-matched node_modules.
// node apps/web/scripts/build-comparison-index-fixture.mjs "$scratch"
// Only build the six indexes. No published MDX, site layout or site build hooks.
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
for (const name of [
  "content/locales.json",
  "content/verticals.json",
  "apps/web/package.json",
  "apps/web/tsconfig.json",
]) {
  write(join(root, name), readFileSync(name));
}
for (const file of [
  "pages/[locale]/vs/index.astro",
  "styles/global.css",
  "content.config.ts",
  ...["collections", "comparisonTitle", "config", "strings", "toolIcons"].map(name => "lib/" + name + ".ts"),
  ...["ComparisonStrip", "Container", "EditOnGitHub", "EmptyState", "Section", "ToolIcon", "ToolMonogram"].map(
    name => "components/" + name + ".astro"
  ),
])
  write(join(web, "src", file), readFileSync("apps/web/src/" + file));

write(
  join(web, "astro.config.mjs"),
  `
import mdx from "@astrojs/mdx";
import tailwindcss from "@tailwindcss/vite";
export default {
  integrations: [mdx()], build: { concurrency: 2 },
  vite: { server: { host: "127.0.0.1" }, plugins: [tailwindcss()] },
};
`
);
write(
  join(web, "src/layouts/BaseLayout.astro"),
  `---
import "~/styles/global.css";
---
<!doctype html>
<html lang={Astro.props.locale}>
  <head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/></head>
  <body><slot /></body>
</html>`
);

const rows = [
  ["pairwise", "revops"],
  ["pairwise", "legal-ops"],
  ["roundup", "revops"],
  ["roundup", "recruiting"],
  ["alternatives", "legal-ops"],
  ["alternatives", "recruiting", "customer-success"],
];
const { locales } = JSON.parse(readFileSync("content/locales.json", "utf8"));
for (const { code: locale } of locales) {
  for (const [i, [type, ...verticals]] of rows.entries()) {
    const slug = type + "-" + verticals[0];
    const data = {
      slug,
      canonical_slug: slug,
      locale,
      type,
      verticals,
      last_updated: "2026-01-0" + (rows.length - i),
      ...(type === "pairwise" ? { tool_a: "alpha", tool_b: "beta" } : { tools: ["alpha", "beta"] }),
    };
    write(join(root, "content/comparisons", locale, slug + ".mdx"), "---\n" + JSON.stringify(data) + "\n---\n");
  }
}
execFileSync(join(scratch, "node_modules/.bin/astro"), ["build"], {
  cwd: web,
  stdio: "inherit",
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
});
