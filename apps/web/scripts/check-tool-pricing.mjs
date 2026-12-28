// Optional, with local Playwright + Chromium. No live site or vendor requests.
// npm run build:page -- tools/metaview tools/clearfeed tools/workable
// node apps/web/scripts/check-tool-pricing.mjs <printed-dist-path>
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [, , directory] = process.argv;
assert(directory, "Pass the output directory from build:page");
const root = resolve(directory);
const origin = "https://layout.invalid";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
let checks = 0;
const failures = [];
try {
  for (const javaScriptEnabled of [false, true]) {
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
    for (const locale of ["en", "de", "es", "fr", "ja", "pt-BR"]) {
      for (const tool of ["metaview", "clearfeed", "workable"]) {
        const path = "/" + locale + "/tools/" + tool + "/";
        const response = await page.goto(origin + path);
        assert.equal(response.status(), 200, path);
        await page.evaluate(() => document.fonts.ready);
        const body = page.locator(".tool-body");
        const links = body.locator("tbody td:first-child a");
        if (tool !== "workable") {
          assert.equal(await body.getByRole("columnheader").count(), 3, path);
          assert.equal(await links.count(), 3, path);
        }
        assert(await page.evaluate(() => {
          const ids = [...document.querySelectorAll("[id]")].map(el => el.id);
          return new Set(ids).size === ids.length;
        }), `Duplicate id on ${path}`);
        for (const [width, height] of [[320, 680], [375, 667], [390, 844], [320, 240], [1280, 960]]) {
          await page.setViewportSize({ width, height });
          await page.evaluate(() => {
            document.activeElement.blur();
            window.scrollTo({ top: 0, behavior: "instant" });
          });
          const measured = await body.evaluate((article) => {
            const overflow = document.documentElement.scrollWidth - innerWidth;
            const clipped = [...article.querySelectorAll("th, td")].some((cell) => {
              const box = cell.getBoundingClientRect();
              return !box.width || box.left < 0 || box.right > innerWidth + 1 ||
                cell.scrollWidth > cell.clientWidth + 1 || cell.scrollHeight > cell.clientHeight + 1 ||
                (cell.tagName === "TD" && parseFloat(getComputedStyle(cell).fontSize) < 14);
            });
            return { overflow, clipped };
          });
          const viewport = { path, width, height, javaScriptEnabled };
          if (measured.overflow || measured.clipped) failures.push({ ...viewport, ...measured });
          checks++;

          const jump = page.locator('.tool-header a[href="#tool-details"]');
          assert.equal(await jump.isVisible(), width < 1024, path);
          if (width < 1024) {
            await jump.press("Enter");
            assert.equal(new URL(page.url()).hash, "#tool-details", path);
            const details = page.locator("#tool-details");
            assert(await details.evaluate(el => el === document.activeElement &&
              el.getBoundingClientRect().top > document.querySelector(".header").getBoundingClientRect().bottom), path);
            for (const selector of [".cta-affiliate", ".aside-inline-link"]) {
              await page.keyboard.press("Tab");
              assert(await details.locator(selector).evaluate(el => el === document.activeElement), path);
            }
            await page.goBack();
            assert.equal(new URL(page.url()).hash, "", path);
          }

          if (tool === "workable") continue;
          // Check both directions. The sticky header can obscure a target
          // on Shift+Tab, especially at 400% zoom (320 × 240).
          await links.first().focus();
          for (const [index, key] of [[0], [1, "Tab"], [2, "Tab"], [1, "Shift+Tab"], [0, "Shift+Tab"]]) {
            if (key) await page.keyboard.press(key);
            const visible = await links.nth(index).evaluate((a) => a === document.activeElement &&
              [...a.getClientRects()].some((r) => a.contains(document.elementFromPoint(
                r.left + r.width / 2, r.top + r.height / 2))));
            if (!visible) failures.push({ ...viewport, link: index, key });
          }
        }
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
console.log({ checks, failures: failures.length, examples: failures.slice(0, 5) });
assert.equal(failures.length, 0, "Tool pricing must fit and keep its links visible");
