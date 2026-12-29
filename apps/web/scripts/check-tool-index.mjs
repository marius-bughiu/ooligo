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
  const visible = page.locator("#results .result-item:not([hidden]) a");
  const paths = () => visible.evaluateAll(links => links.map(link => link.pathname));
  const pageState = () => page.evaluate(() => [location.href, history.length, history.state]);
  for (const locale of locales.length ? locales : ["en", "es", "de", "fr", "ja", "pt-BR"]) {
    await page.goto(origin + "/" + locale + "/tools/");
    await query.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const start = await pageState();
    const total = await count.textContent();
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

      for (const [term, slug] of [
        ["Salesforce", "salesforce"], ["Recruit CRM", "recruit-crm"], ["Ｇｅｍ", "gem"],
        ["Kernel"], ["recruit"], ["crm"], [await query.getAttribute("placeholder")],
      ]) {
        await query.fill(term);
        const matches = await paths();
        assert(matches.length, label + " " + term);
        const target = slug ? `/${locale}/tools/${slug}/` : matches[0];
        if (slug) assert(matches.indexOf(target) > 0, label + " needs an earlier match for " + term);
        await page.keyboard.press("Enter");
        await settle();
        assert.equal(await page.evaluate(() => document.activeElement.pathname), target, label + " " + term);
        assert(await page.evaluate(() => {
          const link = document.activeElement;
          const rect = link.getBoundingClientRect();
          return link.matches(":focus-visible") && rect.top < innerHeight &&
            rect.bottom > document.querySelector(".header").getBoundingClientRect().bottom;
        }), label + " Enter should reveal the focused card");
        assert.deepEqual(await paths(), matches, label + " Enter changed results");
        assert.equal(await count.textContent(), String(matches.length), label);
      }
      await query.fill("SAGARIS");
      await settle();
      await resize(next);
      await page.keyboard.press("Escape");
      await settle();
      assert.deepEqual(await rows(), resized, label + " stale rows after resizing while filtered");
      console.log(label + " passed");
    }

    await query.fill("Salesforce");
    for (const ime of [{ isComposing: true }, { keyCode: 229 }]) {
      assert(await query.evaluate((input, init) => {
        const key = new KeyboardEvent("keydown", { key: "Enter", cancelable: true, bubbles: true, ...init });
        return input.dispatchEvent(key) && input === document.activeElement;
      }, ime), locale + " Enter should stay with the IME");
    }

    // Narrow the results to Claudeforce's category, hiding Salesforce.
    const category = page.locator('select[name="category"]');
    if (!await category.isVisible()) await page.locator(".filter-details summary").click();
    await category.selectOption("ai-agent-platform");
    const filtered = await paths();
    assert(filtered.length && !filtered.includes(`/${locale}/tools/salesforce/`), locale);
    await query.press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement.pathname), filtered[0], locale);
    await query.fill("no-such-tool-213");
    await page.keyboard.press("Enter");
    assert(await query.evaluate(input => input === document.activeElement), locale);
    await page.locator(".catalog-search button").press("Enter");
    await settle();
    assert.equal(await query.inputValue(), "", locale);
    assert.equal(await count.textContent(), total, locale);
    assert(await query.evaluate(input => input === document.activeElement), locale);
    assert.deepEqual(await pageState(), start, locale + " search navigated");
  }
} finally {
  await browser.close();
}
