// Optional browser regression. With Playwright and its Chromium installed locally:
// npm run build:page -- tools/syllo
// node apps/web/scripts/check-mobile-nav.mjs <printed-dist-path> [/en/tools/syllo/]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [, , directory, route = "/en/tools/syllo/"] = process.argv;
assert(directory, "Pass the output directory from build:page");
const root = resolve(directory);
const origin = "https://layout.invalid";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const javaScriptEnabled of [false, true]) {
    const page = await browser.newPage({ javaScriptEnabled, serviceWorkers: "block" });
    page.setDefaultTimeout(5000);
    // Keep requests local, including scripts, fonts and third-party embeds.
    await page.route("**/*", async (intercept) => {
      const request = intercept.request();
      const url = new URL(request.url());
      const name = decodeURIComponent(url.pathname);
      if (url.origin !== origin || name.includes("..") || request.method() !== "GET") {
        return intercept.abort();
      }
      const path = root + name + (name.endsWith("/") ? "index.html" : "");
      await intercept.fulfill({ path }).catch(() => intercept.abort());
    });
    await page.goto(origin + route);
    await page.evaluate(() => document.fonts.ready);
    const toggle = page.locator(".nav-mobile > summary");
    const sheet = page.locator(".mobile-sheet");
    const links = sheet.locator("a");
    // 320 x 240 is also the CSS viewport of a 1280 x 960 window at 400% zoom.
    for (const [width, height] of [[320, 680], [375, 667], [320, 240]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => window.scrollTo(0, 400));
      await toggle.press("Enter");
      const bar = await page.locator(".header").boundingBox();
      const rect = await sheet.boundingBox();
      assert.equal(bar.y, 0, "header stays pinned");
      assert(Math.abs(rect.y - bar.height) <= 1, "sheet starts below the header");
      assert.equal(rect.y + rect.height, height, "sheet reaches the bottom of the viewport");
      assert(await sheet.evaluate((el) => el.scrollWidth === el.clientWidth));
      for (const link of await links.all()) {
        await page.keyboard.press("Tab");
        assert(await link.evaluate((el) => el === document.activeElement), "keyboard skips a link");
      }
      const last = await links.last().boundingBox();
      assert(last.y >= rect.y && last.y + last.height <= height, "last link scrolls into view");
      if (javaScriptEnabled) await page.keyboard.press("Escape");
      else await toggle.press("Space");
      assert(await toggle.evaluate((el) => el === document.activeElement && !el.parentElement.open));
    }
    if (javaScriptEnabled) {
      await toggle.click();
      await links.last().focus();
      await page.keyboard.press("Tab");
      assert(await sheet.isHidden(), "tabbing into the page closes the menu");
    }
    await page.setViewportSize({ width: 1280, height: 960 });
    assert(await toggle.isHidden());
    assert(await page.locator(".nav-desktop").isVisible());
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto(origin + "/en/");
    await toggle.click();
    await sheet.locator('a[href="/en/#newsletter"]').click();
    assert.equal(new URL(page.url()).hash, "#newsletter");
    if (!javaScriptEnabled) await toggle.click();
    assert(await sheet.isHidden(), "same-page destination can be viewed");
    await page.close();
    console.log(`Mobile navigation passed on ${route} with JS ${javaScriptEnabled ? "on" : "off"}`);
  }
} finally {
  await browser.close();
}
