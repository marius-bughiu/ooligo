import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { parse } from "ultrahtml";
import { querySelectorAll } from "ultrahtml/selector";
import { checkImage } from "./ad-image.ts";
import { checkBookings, inventory } from "./check-ads.ts";
import { preparePages } from "./prepare-pages.mjs";

const locales = ["en", "fr"];
const target = { placement: "tool-sidebar", tools: ["clay"], locales };
const red = {
  ...target, starts: "2028-02-28", ends: "2028-02-29", advertiser: "Red Studio",
  src: "/ads/red.svg", href: "https://red.example.invalid/", alt: "Red rectangle",
};
const blue = {
  ...target, starts: "2028-03-01", ends: "2028-03-02", advertiser: "Blue Workshop",
  src: "/ads/blue.svg", href: "https://blue.example.invalid/", alt: "Blue rectangle",
};
const artwork = color => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="500">
  <rect width="600" height="500" fill="${color}"/></svg>`);
// Same dimensions and byte length, different pixels.
const images = new Map([[red, artwork("#ff0000")], [blue, artwork("#0000ff")]]);

function one(node, selector) {
  const found = querySelectorAll(node, selector);
  assert.equal(found.length, 1, selector);
  return found[0];
}

function verifyPage(dist, locale, path, placements) {
  const file = join(dist, locale, path, "index.html");
  const doc = parse(readFileSync(file, "utf8"));
  const sponsored = locale === "en" ? "Sponsored" : "Sponsorisé";
  const available = locale === "en" ? "Ad slot · available" : "Emplacement publicitaire · disponible";
  assert.equal(querySelectorAll(doc, "aside.ad-slot").length, Object.keys(placements).length, file);
  for (const [placement, flight] of Object.entries(placements)) {
    const slot = one(doc, `aside.ad-slot[data-placement="${placement}"]`);
    const label = flight ? `${sponsored} · ${flight.advertiser}` : available;
    assert.equal(slot.attributes["aria-label"], label, file);
    assert.equal(one(slot, ".ad-slot-label-text").children[0].value, label, file);
    assert.equal(querySelectorAll(slot, ".ad-slot-empty").length, flight ? 0 : 1, file);
    assert.equal(querySelectorAll(slot, ".ad-slot-creative").length, flight ? 1 : 0, file);
    assert.equal(querySelectorAll(slot, "img").length, flight ? 1 : 0, file);
    if (!flight) continue;

    const link = one(slot, "a.ad-slot-creative");
    assert.equal(link.attributes.href, flight.href, file);
    assert.equal(link.attributes.rel, "sponsored noopener", file);
    const image = one(link, "img").attributes;
    assert.equal(image.alt, flight.alt, file);
    assert.equal(image.src, flight.src, file);
    assert.equal(image.srcset, undefined, file);
    assert.deepEqual(readFileSync(join(dist, image.src)), images.get(flight), image.src);
  }
}

function verify(dist, expected) {
  for (const locale of locales) {
    verifyPage(dist, locale, "tools/clay", { "tool-sidebar": expected });
    verifyPage(dist, locale, "tools/hubspot", { "tool-sidebar": null });
    verifyPage(dist, locale, "r/revops", { "vertical-banner": null });
    verifyPage(dist, locale, "advertise", { "tool-sidebar": null, "vertical-banner": null });
  }
}

test("static sponsorships change only when the correct UTC package is published", async t => {
  const scratch = mkdtempSync(join(tmpdir(), "ooligo-delivery-"));
  const cwd = process.cwd();
  t.after(() => {
    process.chdir(cwd);
    rmSync(scratch, { recursive: true, force: true });
  });
  const web = join(scratch, "apps/web");
  const source = resolve(import.meta.dirname, "..");
  for (const name of ["content", "node_modules"]) {
    symlinkSync(resolve(source, "../..", name), join(scratch, name), "dir");
  }
  // Config loading generates ZIPs in public/. Keep even those writes disposable.
  for (const name of ["src", "public", "scripts", "package.json", "astro.config.mjs", "tsconfig.json"]) {
    cpSync(join(source, name), join(web, name), {
      recursive: true, filter: path => path !== join(source, "public/ads"),
    });
  }
  process.chdir(web);
  process.env.ASTRO_TELEMETRY_DISABLED = "1";
  process.env.TZ = "America/Los_Angeles";
  process.env.BUILD_ONLY = JSON.stringify({
    tools: locales.flatMap(l => [`${l}/clay.mdx`, `${l}/hubspot.mdx`]),
  });
  // As in build:page, omit warnings only for intentionally empty collections.
  const warn = console.warn;
  t.mock.method(console, "warn", (message, ...args) => {
    if (!/^The collection "(learn|stacks|comparisons|workflows)" does not exist or is empty/.test(message)) {
      warn(message, ...args);
    }
  });
  const { build } = await import("astro");
  const flights = [red, blue];
  checkBookings(flights, inventory());
  mkdirSync("public/ads", { recursive: true });
  for (const [index, flight] of flights.entries()) {
    writeFileSync(join("public", flight.src), images.get(flight));
    await checkImage(flight, index + 1, "public/ads");
  }

  // Supply only the resolver's optional second argument. Astro still evaluates
  // the real adBuildDay, routes, slot and resolver in each fresh server bundle.
  const fixture = join(web, "flights.js");
  writeFileSync(fixture, `
    export * from "./src/lib/ads.ts";
    import { resolveCreative as resolve } from "./src/lib/ads.ts";
    export const resolveCreative = context => resolve(context, ${JSON.stringify(flights)});
  `);
  t.mock.timers.enable({ apis: ["Date"] });
  let published;
  async function publish(at, flight) {
    t.mock.timers.setTime(Date.parse(at));
    const outDir = join(web, `dist-${Date.now()}`);
    await build({
      root: web, outDir, logLevel: "error",
      vite: { resolve: { alias: { "~/lib/ads": fixture } } },
    });
    preparePages(outDir);
    published = outDir;
    verify(published, flight);
    t.diagnostic(`${at} published locally — ${flight?.advertiser ?? "available"}`);
  }

  await publish("2028-02-27T23:59:59.999Z", null);
  await publish("2028-02-28T00:00:00.000Z", red);
  await publish("2028-02-29T23:59:59.999Z", red);
  const prior = join(scratch, "prior");
  cpSync(published, prior, { recursive: true });

  // Miss the handoff. Advancing time alone cannot replace a static release.
  const handoff = "2028-03-01T00:00:00.000Z";
  t.mock.timers.setTime(Date.parse(handoff));
  verify(published, red);
  t.diagnostic(`${handoff} missed publication — stale Red Studio`);
  await publish(handoff, blue);
  verify(prior, red);
  // An old page can still request its lazy image from the new release.
  assert.deepEqual(readFileSync(join(published, red.src)), images.get(red));
  t.diagnostic("Detached prior package still shows Red Studio with its original artwork");
  await publish("2028-03-02T23:59:59.999Z", blue);
  await publish("2028-03-03T00:00:00.000Z", null);
});
