import assert from "node:assert/strict";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { crc32 } from "node:zlib";
import sharp from "sharp";
import { resolveCreative, type AdCreative } from "../src/lib/ads";
import { checkBookings, inventory } from "./check-ads";
import { checkImage } from "./ad-image";

function fixture(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "ooligo-ads-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const broad: AdCreative = {
  placement: "tool-sidebar", advertiser: "Example Studio", alt: "Illustrated planning calendar",
  href: "https://example.invalid/", src: "/ads/example.png", starts: "2028-02-28", ends: "2028-02-29",
};
const banner: AdCreative = { ...broad, placement: "vertical-banner", src: "/ads/example.jpg" };
const pages = new Map([
  ["en", { "tool-sidebar": new Set(["a", "b"]), "vertical-banner": new Set(["x", "y"]) }],
  ["fr", { "tool-sidebar": new Set(["a"]), "vertical-banner": new Set(["x", "y"]) }],
]);

test("offline inventory uses the localized route and includes empty hubs, never the rate sheet", t => {
  const dir = fixture(t);
  writeFileSync(join(dir, "other.mdx"), "---\nlocale: fr\nslug: demo\ncanonical_slug: original\n---\n");
  const actual = inventory(dir);
  assert.deepEqual([...actual.get("fr")!["tool-sidebar"]], ["demo"]);
  assert.equal(actual.get("en")!["tool-sidebar"].size, 0);
  assert.ok(actual.get("en")!["vertical-banner"].size > 0);
  assert.throws(() => checkBookings([broad], actual), /no targets in en/);
});

test("target counts use real pages and each named target must exist in every selected locale", () => {
  assert.deepEqual(checkBookings([], pages), []);
  assert.deepEqual(checkBookings([broad, banner], pages), [
    "Booking #1 tool-sidebar 2028-02-28..2028-02-29 UTC — 3 targets",
    "Booking #2 vertical-banner 2028-02-28..2028-02-29 UTC — 4 targets",
  ]);
  assert.throws(() => checkBookings([{ ...broad, tools: ["a", "b"] }], pages), /tool-sidebar fr\/b/);
  assert.throws(() => checkBookings([{ ...broad, tools: ["b"], locales: ["en", "fr"] }], pages), /fr\/b/);
  assert.throws(() => checkBookings([{ ...banner, verticals: ["a"] }], pages), /vertical-banner en\/a/);
  assert.throws(() => checkBookings([{ ...banner, verticals: ["x", "missing"], locales: ["fr"] }], pages),
    /vertical-banner fr\/missing/);
  assert.match(checkBookings([{ ...broad, tools: ["b"], locales: ["en"] }], pages)[0], /1 target/);
});

test("all broad, localized and named pairs agree with the slots they render in either order", () => {
  const cases: AdCreative[] = [];
  for (const locales of [undefined, ["en"], ["fr"], ["en", "fr"]] as const) {
    for (const tools of [undefined, ["a"]]) cases.push({ ...broad, tools, locales: locales && [...locales] });
    for (const verticals of [undefined, ["x"], ["y"], ["x", "y"]]) cases.push({ ...banner, verticals, locales: locales && [...locales] });
  }
  cases.push({ ...broad, locales: ["en"], tools: ["b"] }, { ...broad, locales: ["en"], tools: ["a", "b"] });
  for (const a of cases) for (const b of cases) {
    const pair = [a, { ...b, starts: a.ends, ends: "2028-03-01" }];
    let conflict = false;
    for (const locale of ["en", "fr"] as const) {
      for (const placement of ["tool-sidebar", "vertical-banner"] as const) {
        for (const target of pages.get(locale)![placement]) {
          const context = { locale, placement, today: a.ends,
            ...(placement === "tool-sidebar" ? { tool: target } : { vertical: target }) };
          const matches = pair.filter(c => c.placement === placement && (!c.locales || c.locales.includes(locale))
            && (!c.tools || c.tools.includes(target)) && (!c.verticals || c.verticals.includes(target)));
          if (matches.length === 2) {
            conflict = true;
            assert.throws(() => resolveCreative(context, pair), /Overlapping/);
          } else {
            assert.equal(resolveCreative(context, pair), matches[0] ?? null);
          }
        }
      }
    }
    if (conflict) assert.throws(() => checkBookings(pair, pages), /overlap: .* 2028-02-29\.\.2028-02-29/);
    else assert.doesNotThrow(() => checkBookings(pair, pages));
  }
});

test("explicit UTC days include both ends, allow next-day handoffs and leave samples unsold", () => {
  const next = { ...broad, starts: "2028-03-01", ends: "2028-03-01" };
  const ctx = { placement: broad.placement, tool: "a", locale: "en" as const };
  for (const entries of [[broad, next], [next, broad]]) {
    checkBookings(entries, pages);
    for (const [today, expected] of [
      ["2028-02-27", null], [broad.starts, broad], [broad.ends, broad], [next.starts, next], ["2028-03-02", null],
    ] as const) assert.equal(resolveCreative({ ...ctx, today }, entries), expected);
  }
  for (const placement of [broad.placement, banner.placement]) {
    assert.equal(resolveCreative({ placement, locale: "en", today: broad.starts }, [broad, banner]), null);
  }
  assert.throws(() => checkBookings([broad, { ...broad, starts: "2028-01-01", ends: "2028-04-01" }], pages),
    /#1 and #2 overlap: tool-sidebar en\/a 2028-02-28\.\.2028-02-29/);
});

test("invalid inputs never widen inventory or print private fields", () => {
  assert.throws(() => checkBookings(null as unknown as AdCreative[], pages), /array/);
  assert.throws(() => checkBookings([null as unknown as AdCreative], pages), /Booking #1 record/);
  for (const patch of [
    { placement: "constructor" }, { tool: "a" }, { verticals: ["x"] }, { placement: banner.placement, tools: ["a"] },
    { tools: [] }, { locales: [] }, { verticals: [] }, { tools: "a" }, { tools: null }, { locales: ["en", "en"] },
    { locales: ["es"] }, { tools: ["", "a"] }, { tools: ["a", "a"] }, { tools: [2] }, { locales: "en" },
    { starts: "2028-02-30" }, { starts: "2027-02-29" }, { starts: "2028-2-02" }, { starts: "2028-03-01" },
    { starts: undefined }, { ends: "" }, { ends: "2028-02-29T00:00Z" }, { ends: null }, { ends: "2028-13-01" },
    { advertiser: "  " }, { alt: "\u200b" }, { alt: null }, { contact: "private" }, { src: undefined },
    ...["", "https:", "https://.", "https:///private", "https://private@example.invalid", "http://private", "javascript:private",
      "https://example.invalid/ private", "/private"].map(href => ({ href })),
    ...["", "/example.png", "https://example.invalid/ad.png", "//private.png", "/ads/../private.png",
      "/ads/%2e%2e/private.png", "/ads/a.png?private", "/ads/a.png#private", "/ads/a.gif", "/ads/a.webp"].map(src => ({ src })),
  ]) {
    assert.throws(() => checkBookings([{ ...broad, ...patch } as AdCreative], pages),
      (error: Error) => error.message.includes("Booking #1") && !error.message.includes("private"));
  }
});

test("only real static 2x files below the limit, including passive SVG", async t => {
  const dir = fixture(t);
  const png = await sharp({ create: { width: 600, height: 500, channels: 3, background: "blue" } }).png().toBuffer();
  const jpg = await sharp({ create: { width: 1456, height: 180, channels: 3, background: "blue" } }).jpeg().toBuffer();
  const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="500">${body}</svg>`;
  const vector = { ...broad, src: "/ads/example.svg" };
  const file = (c: AdCreative) => join(dir, c.src.slice(5));
  const check = (c: AdCreative) => checkImage(c, 1, dir);
  await assert.rejects(check(broad), /local file/);
  writeFileSync(file(broad), png);
  writeFileSync(file(banner), jpg);
  writeFileSync(file(vector), svg('<rect width="600" height="500"/>').padEnd(149999));
  for (const entry of [broad, banner, vector]) await check(entry);
  symlinkSync(file(broad), join(dir, "link.png"));
  await assert.rejects(check({ ...broad, src: "/ads/link.png" }), /local file/);
  await assert.rejects(check({ ...banner, src: broad.src }), /1456×180/);
  // Insert an APNG animation control chunk after IHDR.
  const control = Buffer.from("000000086163544c000000020000000000000000", "hex");
  control.writeUInt32BE(crc32(control.subarray(4, 16)), 16);
  const animated = Buffer.concat([png.subarray(0, 33), control, png.subarray(33)]);
  for (const data of [Buffer.alloc(0), Buffer.alloc(150000), jpg, png.subarray(0, 60), animated]) {
    writeFileSync(file(broad), data);
    await assert.rejects(check(broad), /Booking #1 src/);
  }
  for (const body of ["<script/>", "<style/>", "<animate/>", "<foreignObject/>", '<g onload="x"/>',
    '<image href="https://example.invalid"/>', '<rect fill="url(https://example.invalid)"/>']) {
    writeFileSync(file(vector), svg(body));
    await assert.rejects(check(vector), /static/);
  }
});
