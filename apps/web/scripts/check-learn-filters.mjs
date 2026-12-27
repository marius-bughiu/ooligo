// Optional local Playwright check. Build all locales of these entries first:
// npm run build:page -- learn/what-is-revops learn/compensation-plans learn/crm-hygiene
// node apps/web/scripts/check-learn-filters.mjs <printed-dist-path>
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

assert(process.argv[2], "Pass the output directory from build:page");
const root = resolve(process.argv[2]);
const origin = "https://learn.invalid";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
let checks = 0;
try {
  for (const javaScriptEnabled of [true, false]) {
    const page = await browser.newPage({ javaScriptEnabled, offline: true, serviceWorkers: "block" });
    page.setDefaultTimeout(5000);
    await page.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const name = decodeURIComponent(url.pathname);
      if (url.origin !== origin || name.includes("..") || request.method() !== "GET") return route.abort();
      const path = root + name + (name.endsWith("/") ? "index.html" : "");
      await route.fulfill({ path }).catch(() => route.abort());
    });

    for (const [width, height] of [[320, 680], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      for (const locale of ["en", "es", "de", "fr", "pt-BR", "ja"]) {
        const label = locale + " " + width + "px JS=" + javaScriptEnabled;
        const index = "/" + locale + "/learn/";
        const article = index + "what-is-revops/";
        assert.equal((await page.goto(origin + index)).status(), 200, label);
        await page.evaluate(() => document.fonts.ready);
        const visible = page.locator(".result-item:visible a.learn-card");
        const links = () => visible.evaluateAll((items) => items.map((item) => item.pathname));
        const all = await links();
        assert(all.includes(article) && all.includes(index + "compensation-plans/"), label);
        const rail = page.locator(".filter-rail");
        assert.equal(await rail.isVisible(), javaScriptEnabled, label);
        const toggle = (value) => page.locator('#filter-form input[value="' + value + '"]').press("Space");
        const count = page.locator("#result-count");
        const empty = page.locator("#empty-results");
        const verify = async (expected) => {
          assert.equal((await count.textContent()).trim(), String(expected.length), label + " result count");
          const unit = await count.getAttribute(expected.length === 1 ? "data-singular" : "data-plural");
          assert.equal((await page.locator("#result-count-label").textContent()).trim(), unit, label + " count label");
          assert.deepEqual(await links(), expected, label + " visible articles");
          assert.equal(await empty.isVisible(), !expected.length, label + " empty state");
        };
        let expected = all;
        if (javaScriptEnabled) {
          await toggle("definition");
          await toggle("revops");
          expected = await links();
          assert(expected.includes(article) && expected.length < all.length, label);
        }
        await verify(expected);
        await page.locator('a.learn-card[href="' + article + '"]').press("Enter");
        await page.waitForURL(origin + article);
        assert.equal(await page.locator('.breadcrumbs a[href="' + index + '"]').count(), 1, label);
        await page.goBack();
        await page.waitForURL(origin + index);
        if (javaScriptEnabled) {
          assert.deepEqual(await page.locator("#filter-form :checked").evaluateAll((els) =>
            els.map((el) => el.value).sort()), ["definition", "revops"], label);
        }
        await verify(expected);
        if (javaScriptEnabled) {
          await toggle("definition");
          await toggle("revops");
          await toggle("how-to");
          await toggle("legal-ops");
          await verify([]);
          // There is no article link to follow in this state.
          await page.goto(origin + article);
          await page.goBack();
          await verify([]);
          await page.locator(".filter-reset").press("Enter");
          await empty.waitFor({ state: "hidden" });
          assert.equal(await page.locator("#filter-form :checked").count(), 0, label);
          await verify(all);
        }
        await page.evaluate(() => document.fonts.ready);
        assert(await page.evaluate(() => {
          const layout = document.querySelector(".index-layout");
          const results = document.querySelector("#results");
          return document.documentElement.scrollWidth <= innerWidth &&
            results.scrollWidth <= results.clientWidth + 1 &&
            (!document.querySelector(".filter-rail").hidden || results.clientWidth === layout.clientWidth);
        }), label + " grid is too wide or leaves room for hidden controls");
        checks++;
      }
    }
    await page.close();
  }
  console.log({ checks });
} finally {
  await browser.close();
}
