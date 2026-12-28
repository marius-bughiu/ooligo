// Optional offline check with Playwright and a full tools index.
// node apps/web/scripts/check-tool-index.mjs apps/web/dist [locale ...]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [, , directory, ...locales] = process.argv;
assert(directory, "Pass the build output directory");
const root = resolve(directory);
const origin = "https://directory.invalid";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ offline: true, serviceWorkers: "block" });
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    const name = decodeURIComponent(url.pathname);
    if (url.origin !== origin || name.includes("..") || route.request().method() !== "GET") return route.abort();
    await route.fulfill({ path: root + name + (name.endsWith("/") ? "index.html" : "") })
      .catch(() => route.abort());
  });

  // Read the outer grid items, since measuring descendants can force skipped layout.
  const rows = () => page.locator("#results").evaluate(grid =>
    Array.from(grid.children, item => item.getBoundingClientRect().height));
  const settle = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const resize = async width => {
    await page.setViewportSize({ width, height: 844 });
    await settle();
  };
  const query = page.locator("#catalog-query");
  const count = page.locator("#result-count");
  for (const locale of locales.length ? locales : ["en", "es", "de", "fr", "ja", "pt-BR"]) {
    await page.goto(origin + "/" + locale + "/tools/");
    await query.waitFor();
    await page.evaluate(() => document.fonts.ready);
    // 1000 and 1280 have the same results width but different column counts.
    for (const [width, next] of [[390, 320], [1000, 1280], [1440, 390]]) {
      const label = locale + " " + width + "px";
      await resize(next);
      const resized = await rows();
      await resize(width);
      const before = await rows();
      assert(before.length > 100 && before.every(height => height > 0), label + " needs a full index");
      await query.fill("SAGARIS");
      await settle();
      assert.equal(await count.textContent(), "1", label);
      await page.keyboard.press("Escape");
      await settle();
      assert.equal(await count.textContent(), String(before.length), label);
      assert.deepEqual(await rows(), before, label + " rows changed after clear");

      await page.keyboard.press("Enter");
      const links = page.locator("#results .tool-card");
      assert(await links.first().evaluate(link => link.matches(":focus-visible")), label);
      const deep = links.nth(Math.floor(before.length * 0.85));
      await deep.focus();
      await page.keyboard.press("Tab");
      await settle();
      assert(await deep.evaluate(link => {
        const next = link.parentElement.nextElementSibling.querySelector("a");
        const rect = next.getBoundingClientRect();
        return next === document.activeElement && next.matches(":focus-visible") &&
          rect.top < innerHeight && rect.bottom > document.querySelector(".header").getBoundingClientRect().bottom;
      }), label + " Tab should reveal the next card");
      assert.deepEqual(await rows(), before, label + " rows shifted on scroll");

      await query.fill("SAGARIS");
      await settle();
      await resize(next);
      await page.keyboard.press("Escape");
      await settle();
      assert.deepEqual(await rows(), resized, label + " stale rows after resizing while filtered");
      console.log(label + " passed");
    }
  }
} finally {
  await browser.close();
}
