// With local Playwright and Chromium (or CHROMIUM_PATH), run offline:
// npm run build:page -- workflows/candidate-engagement-sequence-n8n workflows/hiring-funnel-anomaly-n8n workflows/contract-summary-skill
// node apps/web/scripts/check-workflow-tables.mjs <printed-dist-path>
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const directory = process.argv[2];
assert(directory, "Pass the output directory from build:page");
const root = resolve(directory);
const origin = "https://layout.invalid";
const workflows = [
  ["candidate-engagement-sequence-n8n", 3],
  ["hiring-funnel-anomaly-n8n", 2],
  ["contract-summary-skill", 4],
];
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--disable-gpu"] });

// Poll from Node so this also works when page scripts and timers are disabled.
async function scrollWithKeys(frame, key, reached, path) {
  for (let i = 0; i < 24; i++) {
    await frame.page().keyboard.press(key, { delay: 30 });
    if (await frame.evaluate(reached)) return;
  }
  assert.fail(path + " did not scroll with " + key);
}

let checks = 0;
try {
  for (const javaScriptEnabled of [false, true]) {
    const page = await browser.newPage({ javaScriptEnabled, offline: true, serviceWorkers: "block" });
    page.setDefaultTimeout(5000);
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      const name = decodeURIComponent(url.pathname);
      if (url.origin !== origin || name.includes("..") || route.request().method() !== "GET") return route.abort();
      const path = root + name + (name.endsWith("/") ? "index.html" : "");
      await route.fulfill({ path }).catch(() => route.abort());
    });

    for (const locale of ["en", "es", "de", "fr", "pt-BR", "ja"]) {
      for (const [slug, columns] of workflows) {
        const path = "/" + locale + "/workflows/" + slug + "/";
        assert.equal((await page.goto(origin + path)).status(), 200, path);
        await page.evaluate(() => document.fonts.ready);
        const table = page.locator(".prose").getByRole("table");
        assert.equal(await table.getByRole("columnheader").count(), columns, path);
        const frame = page.locator(".prose").getByRole("region", { name: /\S/ });
        // 320 x 240 is the CSS viewport at 400% zoom on a 1280 x 960 window.
        for (const [width, height] of [[320, 680], [375, 667], [390, 844], [768, 900], [1280, 960], [320, 240]]) {
          await page.setViewportSize({ width, height });
          const label = [path, width, height, "JS", javaScriptEnabled].join(" ");
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, label);
          assert.equal(await frame.count(), 1, label);
          const scrollable = await frame.evaluate((el) => el.scrollWidth > el.clientWidth);
          assert.equal(await page.locator(".scroll-hint").isVisible(), scrollable, label);
          assert(await table.evaluate((el) => {
            const box = el.parentElement.getBoundingClientRect();
            return box.left >= 0 && box.right <= innerWidth && el.tBodies[0].rows.length > 0 &&
              [...el.querySelectorAll("th, td")].every((cell) =>
                cell.clientWidth > 0 && cell.clientWidth <= box.width &&
                cell.scrollWidth <= cell.clientWidth + 1 && cell.scrollHeight <= cell.clientHeight + 1 &&
                parseFloat(getComputedStyle(cell).fontSize) >= 14);
          }), label + " unreadable or clipped cells");
          checks++;
        }

        // Long, unbroken strings must wrap inside their columns even at zoom.
        const scrollable = await frame.evaluate((el) => {
          for (const cell of [el.querySelector("th"), el.querySelector("td")]) {
            cell.textContent = "LongIdentifier".repeat(20);
            if (cell.scrollWidth > cell.clientWidth + 1 || cell.clientWidth > el.clientWidth) {
              throw new Error("Unwrapped identifier in " + location.pathname);
            }
          }
          return el.scrollWidth > el.clientWidth;
        });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, path);
        assert.equal(scrollable, columns > 2, path);

        await frame.scrollIntoViewIfNeeded({ timeout: 30000 });
        await frame.focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        assert(await frame.evaluate((el) => el === document.activeElement && getComputedStyle(el).outlineStyle !== "none"), path);
        if (scrollable) {
          await scrollWithKeys(frame, "ArrowRight", (el) => el.scrollLeft + el.clientWidth >= el.scrollWidth - 1, path);
          await scrollWithKeys(frame, "ArrowLeft", (el) => el.scrollLeft === 0, path);
          assert.equal(await page.evaluate(() => window.scrollX), 0, path);
        }
        await page.keyboard.press("Tab");
        assert(await frame.evaluate((el) => el !== document.activeElement), path + " trapped focus");
      }
    }
    await page.close();
  }
  console.log({ checks });
} finally {
  await browser.close();
}
