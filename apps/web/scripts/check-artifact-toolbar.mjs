// Optional browser regression with Playwright and its Chromium installed locally.
// npm run build:page -- workflows/mcp-server-leandata-routing workflows/evidence-collection-ediscovery-n8n
// node apps/web/scripts/check-artifact-toolbar.mjs <printed-dist-path>
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const directory = process.argv[2];
assert(directory, "Pass the output directory from build:page");
const root = resolve(directory);
const workflows = [
  ["mcp-server-leandata-routing", ["README.md", "src/leandata_routing_mcp/server.py"]],
  ["evidence-collection-ediscovery-n8n", ["evidence-collection-ediscovery-n8n.json"]],
];
// Chromium downloads bypass route.fulfill. Serve only the fixture files on loopback.
const files = new Map(workflows.flatMap(([slug, names]) => names.map((name) => {
  const path = "/artifacts/" + slug + "/" + name;
  return [path, readFileSync(root + path)];
})));
const server = createServer((request, response) => {
  const body = files.get(request.url);
  if (!body || request.method !== "GET") return response.writeHead(404).end();
  response.writeHead(200, { "Content-Type": "application/octet-stream" }).end(body);
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
server.unref();
const origin = "http://127.0.0.1:" + server.address().port;
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
let checks = 0;
try {
  const page = await browser.newPage({ serviceWorkers: "block", reducedMotion: "reduce", acceptDownloads: true });
  page.setDefaultTimeout(5000);
  // Only serve the scoped output. Never send requests to previews or analytics.
  await page.context().route("**/*", async (route) => {
    const url = new URL(route.request().url());
    const name = decodeURIComponent(url.pathname);
    if (url.origin !== origin || name.includes("..") || route.request().method() !== "GET") return route.abort();
    if (files.has(name)) return route.continue();
    const path = root + name + (name.endsWith("/") ? "index.html" : "");
    await route.fulfill({ path }).catch(() => route.abort());
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { async writeText(text) { window.copied = text; } } });
  });

  for (const locale of ["en", "es", "de", "fr", "pt-BR", "ja"]) {
    for (const [slug, names] of workflows) {
      const url = origin + "/" + locale + "/workflows/" + slug + "/";
      assert.equal((await page.goto(url)).status(), 200, url);
      for (const [width, height] of [[320, 680], [375, 667], [320, 240], [1280, 900]]) {
        await page.setViewportSize({ width, height });
        for (const name of names) {
          const label = locale + " " + width + "x" + height + " " + name;
          const card = page.locator(".ab-file-card-view").filter({ hasText: name });
          await card.press("Enter");
          const pane = page.locator('.ab-pane-file[data-active="true"]');
          const back = pane.locator(".ab-back");
          await page.evaluate(() => document.fonts.ready);
          assert.equal(await pane.locator(".ab-filename").textContent(), name, label);
          const fits = () => pane.evaluate((pane) => {
            const items = pane.querySelectorAll(".ab-back, .ab-toolbar, .ab-filename, .ab-lang, .ab-action");
            return document.documentElement.scrollWidth === innerWidth && [...items].every((item) => {
              const r = item.getBoundingClientRect();
              return r.width > 0 && r.left >= 0 && r.right <= innerWidth &&
                item.scrollWidth <= item.clientWidth + 1 && item.scrollHeight <= item.clientHeight + 1;
            });
          });
          assert(await fits(), label + " overflows or clips");
          const focused = (item) => item.evaluate((el) => {
            const r = el.getBoundingClientRect();
            const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return document.activeElement === el && el.contains(top);
          });
          assert(await focused(back), label + " lost focus on open");
          const controls = pane.locator("button.ab-copy[data-ab-copy], a.ab-download[download], a.ab-edit[href]");
          assert.equal(await controls.count(), 3, label + " missing a file action");
          const actions = await pane.locator(".ab-action").all();
          assert.equal(actions.length, name.endsWith(".json") ? 5 : 3, label);
          for (const action of actions) {
            await page.keyboard.press("Tab");
            assert(await focused(action), label + " skipped a control");
            if (await action.getAttribute("data-view-toggle") === "source") await page.keyboard.press("Enter");
            if (await action.getAttribute("data-ab-copy") !== null) {
              await page.evaluate(() => { window.copied = null; });
              await page.keyboard.press("Enter");
              assert.equal(await page.evaluate(() => window.copied), await pane.locator("pre:visible").textContent(), label);
              assert(await fits(), label + " overflows after copying");
            }
            if (await action.getAttribute("download") !== null) {
              const path = "/artifacts/" + slug + "/" + name;
              assert.equal(await action.getAttribute("href"), path, label);
              assert.equal(await action.getAttribute("download"), name, label);
              const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);
              assert(readFileSync(await download.path()).equals(files.get(path)), label + " download differs");
              await download.delete();
            }
          }
          if (name === "README.md") {
            if (width === 1280) {
              const title = await pane.locator(".ab-filename").boundingBox();
              const copy = await pane.locator(".ab-copy").boundingBox();
              assert(Math.abs(title.y + title.height / 2 - copy.y - copy.height / 2) <= 1, label + " split the desktop row");
            }
            const code = pane.locator("pre");
            await page.keyboard.press("Tab");
            assert(await code.evaluate((el) => document.activeElement === el), label + " skipped code");
            await code.evaluate((el) => { el.scrollLeft = 0; });
            await page.keyboard.press("ArrowRight");
            await page.waitForFunction(() => document.activeElement.scrollLeft > 0);
            assert.equal(await page.evaluate(() => window.scrollX), 0, label + " moved the page");
            for (const control of [back, ...actions].reverse()) {
              await page.keyboard.press("Shift+Tab");
              assert(await focused(control), label + " obscured a control when returning from code");
            }
          }
          await back.press("Enter");
          assert(await focused(card), label + " lost focus on return");
          const side = page.locator(".ab-side-link").filter({ hasText: name });
          await side.press("Enter");
          assert(await focused(back), label + " lost focus from sidebar");
          await page.keyboard.press("Enter");
          assert(await focused(side), label + " lost focus returning to sidebar");
          checks++;
        }
      }
    }
  }
  console.log({ checks });
} finally {
  await browser.close();
  server.close();
}
