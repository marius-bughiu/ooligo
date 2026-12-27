// node apps/web/scripts/check-inline-code.mjs <printed-dist-path>
// First run: npm run build:page -- workflows/mcp-server-attio-revops
// To exercise long file lists, also pass workflows/mcp-server-leandata-routing
// and workflows/mcp-server-outreach-revops to build:page and to this script.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [, , directory, ...pages] = process.argv;
assert(directory, "Pass the output directory from build:page");
const root = resolve(directory);
const origin = "https://layout.invalid";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
let checks = 0;
const failures = [];
try {
  for (const javaScriptEnabled of [true, false]) {
    const page = await browser.newPage({ javaScriptEnabled, serviceWorkers: "block" });
    page.setDefaultTimeout(5000);
    await page.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const name = decodeURIComponent(url.pathname);
      if (url.origin !== origin || name.includes("..") || request.method() !== "GET") return route.abort();
      const path = root + name + (name.endsWith("/") ? "index.html" : "");
      await route.fulfill({ path }).catch(() => route.abort());
    });
    for (const locale of ["en", "es", "de", "fr", "ja", "pt-BR"]) {
      for (const entry of pages.length ? pages : ["workflows/mcp-server-attio-revops"]) {
        const path = "/" + locale + "/" + entry + "/";
        const response = await page.goto(origin + path);
        assert.equal(response.status(), 200, path);
        await page.evaluate(() => document.fonts.ready);
        if (entry === "workflows/mcp-server-attio-revops") {
          assert(await page.locator(".prose :not(pre) > code").count() > 0, path + " needs inline code");
        }
        for (const width of [320, 375, 768, 1280]) {
          await page.setViewportSize({ width, height: 680 });
          const { measured, oversized } = await page.evaluate(() => {
            const heading = document.querySelector(".wf-title");
            const pane = document.querySelector(".ab-layout > .ab-main");
            return {
              measured: document.documentElement.scrollWidth,
              oversized: heading && heading.scrollWidth > heading.clientWidth + 1 ? "heading"
                : pane && pane.clientWidth > pane.parentElement.clientWidth + 1 ? "article" : null,
            };
          });
          if (measured !== width || oversized) failures.push({ path, javaScriptEnabled, width, measured, oversized });
          checks++;
        }
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
console.log({ checks, failures: failures.length, examples: failures.slice(0, 3) });
assert.equal(failures.length, 0, "Headings and content must fit without page-level scrolling");
