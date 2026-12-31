// After build-comparison-index-fixture.mjs, with Playwright available on NODE_PATH:
// CHROMIUM_PATH=... node apps/web/scripts/check-comparison-filters.mjs "$scratch/fixture/apps/web/dist"
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { resolve } from "node:path";

const root = resolve(process.argv[2]);
const origin = "https://comparisons.invalid";
const roundup = ["roundup-revops"];
const alternatives = ["alternatives-legal-ops", "alternatives-recruiting"];
const all = ["pairwise-revops", "pairwise-legal-ops", ...roundup, "roundup-recruiting", ...alternatives];
const { chromium } = createRequire(import.meta.url)("playwright");
assert(process.env.CHROMIUM_PATH, "Set CHROMIUM_PATH to the cached Chromium headless shell");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--disable-background-networking", "--disable-back-forward-cache"],
});
after(() => browser.close());

async function fixture(t, locale, width = 1280) {
  const index = "/" + locale + "/vs/";
  const context = await browser.newContext({
    offline: true,
    serviceWorkers: "block",
    viewport: { width, height: 800 },
  });
  const errors = [];
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, []);
  });
  context.setDefaultTimeout(5000);
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin && !url.search && route.request().method() === "GET") {
      if (url.pathname === index) return route.fulfill({ path: root + index + "index.html" });
      if (/^\/_astro\/[\w.-]+\.(css|woff2)$/.test(url.pathname)) {
        return route.fulfill({ path: root + url.pathname });
      }
      if (url.pathname === "/" || all.some(slug => url.pathname === index + slug + "/")) {
        return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Fixture</title>" });
      }
    }
    errors.push("unexpected request");
    return route.abort();
  });
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(origin + "/");
  await page.goto(origin + index);
  const form = page.locator("#filter-form");
  const reset = form.locator("[type=reset]");
  const links = page.locator("#results").getByRole("link");
  const selected = () => form.getByRole("checkbox", { checked: true }).evaluateAll(inputs => inputs.map(i => i.value));
  async function verify(checked, slugs) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(page.url(), origin + index);
    assert.deepEqual(await selected(), checked);
    const count = page.locator("#result-count");
    const unit = await count.getAttribute(slugs.length === 1 ? "data-singular" : "data-plural");
    assert.deepEqual(
      {
        count: (await count.textContent()).trim(),
        label: (await page.locator("#result-count-label").textContent()).trim(),
        links: await links.evaluateAll(items => items.map(a => a.getAttribute("href"))),
        empty: await page.locator("#empty-results").getByRole("status").isVisible(),
      },
      {
        count: String(slugs.length),
        label: unit,
        links: slugs.map(slug => index + slug + "/"),
        empty: !slugs.length,
      }
    );
    assert.equal(await page.locator("#results .result-item:visible").count(), slugs.length);
    assert.deepEqual(
      await page.evaluate(() => [
        history.state,
        history.scrollRestoration,
        document.cookie,
        localStorage.length,
        sessionStorage.length,
      ]),
      [null, "auto", "", 0, 0]
    );
  }
  await verify([], all);
  return { page, form, reset, links, selected, verify };
}

for (const locale of ["en", "es", "pt-BR", "ja", "fr", "de"]) {
  test(locale + " rebuilt comparison index on Back and Forward", async t => {
    const { page, form, reset, links, verify } = await fixture(t, locale);
    const filters = ["roundup", "revops"];
    for (const value of filters) await form.locator('[value="' + value + '"]').press("Space");
    await verify(filters, roundup);
    await reset.press("Tab");
    assert(await links.first().evaluate(a => a.matches(":focus-visible")));
    const detail = await links.first().getAttribute("href");
    await page.keyboard.press("Enter");
    await page.waitForURL(origin + detail);
    await page.goBack();
    assert.equal(await page.evaluate(() => performance.getEntriesByType("navigation")[0].type), "back_forward");
    await verify(filters, roundup);
    await page.goForward();
    assert.equal(page.url(), origin + detail);
    await page.goBack();
    await verify(filters, roundup);
    await page.goBack();
    assert.equal(page.url(), origin + "/");
    await page.goForward();
    await verify(filters, roundup);

    await reset.press("Enter");
    await verify([], all);
    await page.reload();
    await verify([], all);
  });

  test(locale + " Alternatives, empty results and reload", async t => {
    const { page, form, reset, links, selected, verify } = await fixture(t, locale, 390);
    await form.locator('label:has([value="alternatives"])').click();
    await verify(["alternatives"], alternatives);
    await links.first().click();
    await page.waitForURL(origin + "/" + locale + "/vs/" + alternatives[0] + "/");
    await page.goBack();
    await verify(["alternatives"], alternatives);
    await form.locator('[value="revops"]').press("Space");
    await verify(["alternatives", "revops"], []);
    // There is no comparison link to follow in the empty state.
    await page.goto(origin + "/");
    await page.goBack();
    await verify(["alternatives", "revops"], []);
    await form.locator('[value="revops"]').press("Space");
    await verify(["alternatives"], alternatives);
    // Reload may clear the selection. Follow the browser's controls either way.
    await page.reload();
    if ((await selected()).length) await verify(["alternatives"], alternatives);
    else await verify([], all);
    await reset.click();
    await verify([], all);
  });

  test(locale + " restored controls without change events", async t => {
    const { page, form, reset, verify } = await fixture(t, locale, 390);
    const checkbox = form.locator('[value="alternatives"]');
    await checkbox.focus();
    // Replay a cached document and a rebuild that finishes restoring after pageshow.
    async function restore(checked, persisted) {
      await page.evaluate(
        ({ checked, persisted }) => {
          dispatchEvent(new PageTransitionEvent("pagehide", { persisted }));
          const show = () => dispatchEvent(new PageTransitionEvent("pageshow", { persisted }));
          if (!persisted) show();
          for (const input of document.querySelectorAll("#filter-form input")) {
            input.checked = checked.includes(input.value);
          }
          if (persisted) show();
        },
        { checked, persisted }
      );
    }
    await restore(["alternatives"], true);
    await verify(["alternatives"], alternatives);
    await restore(["alternatives", "revops"], false);
    await verify(["alternatives", "revops"], []);
    await restore(["alternatives", "customer-success"], true);
    await verify(["alternatives", "customer-success"], [alternatives[1]]);
    assert(await checkbox.evaluate(input => input === document.activeElement));
    await reset.press("Enter");
    await verify([], all);
  });
}
