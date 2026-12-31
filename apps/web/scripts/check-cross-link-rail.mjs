// After build-cross-link-rail-fixture.mjs, with cached Playwright on NODE_PATH:
// CHROMIUM_PATH=... node apps/web/scripts/check-cross-link-rail.mjs "$scratch"
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const root = resolve(process.argv[2], "fixture");
const titles = JSON.parse(readFileSync(root + "/titles.json", "utf8"));
const dist = root + "/apps/web/dist";
const origin = "https://rails.invalid";

// textContent and the accessible name still include an ellipsized suffix.
// Check the actual boxes of every title, type and arrow before activation.
async function layout({ scale, narrow }) {
  document.documentElement.style.fontSize = scale + "%";
  const rail = document.querySelector('[aria-labelledby="tool-comparisons"]');
  rail.style.maxWidth = narrow ? "240px" : "";
  await document.fonts.ready;
  const errors = [];
  if (narrow && rail.clientWidth > 240) errors.push("rail overflow");
  if (document.documentElement.scrollWidth > innerWidth) errors.push("page overflow");
  const [first, second] = document.querySelectorAll(".rail-wide .rail-item");
  if ((first.offsetTop === second.offsetTop) !== (innerWidth >= 768)) errors.push("wrong wide rail column count");
  for (const link of document.querySelectorAll(".rail-link")) {
    const row = link.getBoundingClientRect();
    const list = link.closest(".rail-list").getBoundingClientRect();
    if (row.left < list.left - 1 || row.right > list.right + 1) errors.push(link.pathname + " exceeds list");
    if (link === document.activeElement) {
      const top = document.querySelector("body > header").getBoundingClientRect().bottom;
      if (!link.matches(":focus-visible") || !parseFloat(getComputedStyle(link).outlineWidth) ||
          row.top < top || row.bottom > innerHeight + 1) errors.push(link.pathname + " obscured focus");
    }
    const boxes = [];
    for (const part of link.children) {
      const box = part.getBoundingClientRect();
      if (!box.width || !box.height || !part.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
          part.scrollWidth > part.clientWidth + 1 || part.scrollHeight > part.clientHeight + 1 ||
          box.left < row.left - 1 || box.right > row.right + 1 || box.top < row.top - 1 || box.bottom > row.bottom + 1) {
        errors.push(link.pathname + " hidden or clipped " + part.textContent);
      }
      if (boxes.some(b => b.left < box.right && box.left < b.right && b.top < box.bottom && box.top < b.bottom)) {
        errors.push(link.pathname + " overlapping " + part.textContent);
      }
      boxes.push(box);
    }
  }
  return errors;
}

const { chromium } = createRequire(import.meta.url)("playwright");
assert.match(process.env.CHROMIUM_PATH ?? "", /\/(chrome-headless-shell|headless_shell)$/, "Use a cached headless shell");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH, args: ["--disable-background-networking"],
});
try {
  const context = await browser.newContext({ javaScriptEnabled: false, offline: true, serviceWorkers: "block" });
  const errors = [];
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin && !url.search && route.request().method() === "GET") {
      if (/^\/(en|es|pt-BR|de|fr|ja)\/tools\/orbit\/$/.test(url.pathname)) {
        return route.fulfill({ path: dist + url.pathname + "index.html" });
      }
      if (/^\/_astro\/[\w.-]+\.(css|woff2)$/.test(url.pathname)) {
        return route.fulfill({ path: dist + url.pathname });
      }
    }
    errors.push("unexpected request");
    return route.abort();
  });
  const page = await context.newPage();
  for (const [locale, [prefix, sales, support]] of Object.entries(titles)) {
    await page.goto(origin + "/" + locale + "/tools/orbit/");
    assert(await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].some(font => font.status === "loaded" && font.family.includes("Geist"));
    }), "Expected the built stylesheet and local fonts");
    const rail = page.locator('[aria-labelledby="tool-comparisons"]');
    const links = rail.getByRole("link");
    assert.deepEqual(await links.evaluateAll(items => items.map(a => [
      a.getAttribute("href"), a.querySelector(".rail-link-label").textContent, a.querySelector(".rail-link-meta").textContent,
    ])), [
      ["/" + locale + "/vs/sales/", prefix + sales, "roundup"],
      ["/" + locale + "/vs/support/", prefix + support, "roundup"],
    ]);
    for (const suffix of [sales, support]) {
      assert.equal(await rail.getByRole("link", { name: prefix + suffix + " roundup", exact: true }).count(), 1);
    }
    const compact = page.locator(".rail-compact .rail-link:visible");
    assert.equal(await compact.count(), 5);
    assert.equal(await page.locator(".rail-wide .rail-link:visible").count(), 2);
    assert.equal(await page.locator('.rail-link-chev[aria-hidden="true"]:visible').count(), 7);
    for (const [width, narrow = false] of [[320], [390], [767], [768], [1280], [1280, true]]) {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
      async function check(scale, state) {
        const issues = await page.evaluate(layout, { scale, narrow });
        if (issues.length) errors.push({ locale, width, scale, narrow, state, issues });
      }
      for (const scale of [100, 150, 200]) {
        await check(scale, "unfocused");
        if (width !== 320 && width !== 1280) continue;
        // Tab from the alternative to each comparison, then back from the workflow.
        await compact.first().focus();
        for (const [key, index] of [["Tab", 1], ["Tab", 2], ["Tab", 3], ["Shift+Tab", 2], ["Shift+Tab", 1]]) {
          await page.keyboard.press(key);
          assert(await compact.nth(index).evaluate(a => a === document.activeElement), "Unexpected " + key + " order");
          await check(scale, key);
        }
        await page.evaluate(() => document.activeElement.blur());
      }
    }
  }
  assert.equal(errors.length, 0, JSON.stringify(errors.slice(0, 2)));
  console.log("Compact and wide rails passed in six locales at three text sizes, including keyboard focus.");
} finally {
  await browser.close();
}
