import { appendFileSync, existsSync, readdirSync, readFileSync, unlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const FILE_LIMIT = 20_000;
const PAGES_CONFIG = new Set(["_headers", "_redirects", "_routes.json", "_worker.js"]);
const { locales, default_locale: defaultLocale } = JSON.parse(
  readFileSync(new URL("../../../content/locales.json", import.meta.url), "utf8"),
);

// Cloudflare applies a 200 proxy even when a file exists at the requested URL.
// Only share complete, byte-identical directories so a localized card can never
// be shadowed. Keep the original SVGs for Astro dev, preview and build:page.
export function preparePages(dist, fileLimit = FILE_LIMIT) {
  const originals = new Map();
  const rules = [];
  const duplicates = [];
  const codes = new Set([defaultLocale, ...locales.map(({ code }) => code)]);
  for (const code of codes) {
    const dir = join(dist, "og", code, "tools");
    if (!existsSync(dir)) continue;
    const files = readdirSync(dir);
    if (!files.length || !files.every(name => /^[a-z0-9-]+\.svg$/.test(name))) continue;

    const cards = new Map(files.map(name => [name, readFileSync(join(dir, name))]));
    const match = [...originals].find(([, other]) =>
      other.size === cards.size && files.every(name => other.get(name)?.equals(cards.get(name))),
    );
    if (match) {
      rules.push(`/og/${code}/tools/* /og/${match[0]}/tools/:splat 200`);
      duplicates.push(...files.map(name => join(dir, name)));
    } else {
      originals.set(code, cards);
    }
  }

  const assets = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && !(entry.parentPath === dist && PAGES_CONFIG.has(entry.name)))
    .length - duplicates.length;
  if (assets > fileLimit) {
    throw new Error(`Cloudflare Pages file limit exceeded: ${assets}/${fileLimit} files after sharing ${duplicates.length} tool images`);
  }

  // The committed _redirects contains only exact aliases. Pages requires
  // wildcard rules to follow them. Never proxy to another proxy.
  if (rules.length) {
    appendFileSync(join(dist, "_redirects"), "\n" + rules.join("\n") + "\n");
    for (const file of duplicates) unlinkSync(file);
  }

  return { assets, removed: duplicates.length, rules: rules.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { assets, removed, rules } = preparePages(fileURLToPath(new URL("../dist", import.meta.url)));
  console.log(`[pages] Shared ${removed} duplicate tool images via ${rules} proxies. Upload size: ${assets}/${FILE_LIMIT} files.`);
  if (assets >= FILE_LIMIT * 0.9) console.warn(`::warning::Cloudflare Pages has only ${FILE_LIMIT - assets} files remaining.`);
}
