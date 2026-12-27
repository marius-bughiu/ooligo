import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "@astrojs/markdown-remark";
import { z } from "astro/zod";
import { globSync } from "tinyglobby";
import { AD_CREATIVES, type AdCreative, type AdPlacementId } from "../src/lib/ads.ts";
import { locales, verticals } from "../src/lib/config.ts";
import { checkImage } from "./ad-image.ts";

const toolsDir = fileURLToPath(new URL("../../../content/tools/", import.meta.url));
const adsDir = fileURLToPath(new URL("../public/ads/", import.meta.url));
type Inventory = Map<string, Record<AdPlacementId, Set<string>>>;

// Mirror the two getStaticPaths functions. Tool URLs use frontmatter, not
// filenames or canonical slugs. Even an empty vertical hub carries its slot.
export function inventory(directory = toolsDir): Inventory {
  const pages: Inventory = new Map();
  for (const { code } of locales) {
    pages.set(code, {
      "tool-sidebar": new Set(),
      "vertical-banner": new Set(verticals.map(v => v.slug)),
    });
  }
  for (const file of globSync("**/*.mdx", { cwd: directory }).sort()) {
    const { locale, slug } = parseFrontmatter(readFileSync(join(directory, file), "utf8")).frontmatter;
    const tools = pages.get(locale)?.["tool-sidebar"];
    if (!tools || typeof slug !== "string" || !/^[a-z0-9-]+$/.test(slug) || tools.has(slug)) {
      throw new Error(`Invalid or duplicate tool route in ${file}`);
    }
    tools.add(slug);
  }
  return pages;
}

const text = z.string().regex(/[\p{L}\p{N}]/u, "expected descriptive text");
const day = z.string().date("expected YYYY-MM-DD").refine(value => !value.startsWith("0000"), "invalid year");
const selection = (pattern: RegExp) => z.array(z.string().regex(pattern, "invalid target or locale")).min(1, "empty selection")
  .refine(items => new Set(items).size === items.length, "duplicate selection").optional();
const booking = z.object({
  placement: z.enum(["tool-sidebar", "vertical-banner"]),
  advertiser: text,
  alt: text,
  href: z.string().refine(value => {
    if (!/^https:\/\/[^/\\?#]/i.test(value) || /[\s\\\p{Cc}]/u.test(value) || !URL.canParse(value)) return false;
    const url = new URL(value);
    return !url.username && !url.password && !/^\.+$/.test(url.hostname);
  }, "expected an HTTPS destination without credentials"),
  src: z.string().regex(/^\/ads\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.(png|jpe?g|svg)$/, "expected /ads/<file>.png, .jpg or .svg"),
  starts: day,
  ends: day,
  locales: selection(/^[a-zA-Z0-9-]+$/),
  tools: selection(/^[a-z0-9-]+$/),
  verticals: selection(/^[a-z0-9-]+$/),
}).strict();

export function checkBookings(bookings: readonly AdCreative[], pages: Inventory) {
  const slots = new Map<string, number[]>();
  if (!Array.isArray(bookings)) throw new Error("AD_CREATIVES must be an array");
  return Array.from(bookings, (entry, index) => {
    const id = `Booking #${index + 1}`;
    const parsed = booking.safeParse(entry);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      // Never echo arbitrary values, private fields or destination URLs.
      const reason = ["custom", "invalid_string", "too_small"].includes(issue.code)
        ? issue.message : "invalid or unexpected field";
      throw new Error(`${id} ${issue.path.join(".") || "record"}: ${reason}`);
    }
    const { placement, locales, tools, verticals, starts, ends } = parsed.data;
    const sidebar = placement === "tool-sidebar";
    if (sidebar ? verticals : tools) {
      throw new Error(`${id} ${placement}: misplaced ${sidebar ? "verticals" : "tools"}`);
    }
    if (starts > ends) throw new Error(`${id}: starts ${starts} after ends ${ends}`);

    let count = 0;
    for (const locale of locales ?? pages.keys()) {
      const available = pages.get(locale)?.[placement];
      if (!available) throw new Error(`${id} ${placement}: unknown locale ${locale}`);
      if (!tools && !verticals && !available.size) throw new Error(`${id} ${placement}: no targets in ${locale}`);
      for (const slug of tools ?? verticals ?? available) {
        const slot = `${placement} ${locale}/${slug}`;
        if (!available.has(slug)) throw new Error(`${id}: unavailable ${slot}`);
        const prior = slots.get(slot) ?? [];
        for (const other of prior) {
          const flight = bookings[other];
          if (flight.starts <= ends && starts <= flight.ends) {
            const first = starts > flight.starts ? starts : flight.starts;
            const last = ends < flight.ends ? ends : flight.ends;
            throw new Error(`Bookings #${other + 1} and #${index + 1} overlap: ${slot} ${first}..${last}`);
          }
        }
        prior.push(index);
        slots.set(slot, prior);
        count++;
      }
    }
    if (!count) throw new Error(`${id} ${placement}: no targets`);
    return `${id} ${placement} ${starts}..${ends} UTC — ${count} target${count === 1 ? "" : "s"}`;
  });
}

export async function checkAds() {
  const pages = inventory();
  const lines = checkBookings(AD_CREATIVES, pages);
  for (const [index, entry] of AD_CREATIVES.entries()) {
    await checkImage(entry, index + 1, adsDir);
  }
  const totals = (placement: AdPlacementId) => [...pages.values()].reduce((n, p) => n + p[placement].size, 0);
  const count = `${lines.length} booking${lines.length === 1 ? "" : "s"}`;
  console.log(`Direct ads: ${count}, ${totals("tool-sidebar")} tool pages, ${totals("vertical-banner")} hubs`);
  for (const line of lines) console.log(line);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  checkAds().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
