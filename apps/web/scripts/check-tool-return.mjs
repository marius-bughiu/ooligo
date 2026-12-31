// Run after build-tool-index-fixture.mjs, with Playwright available on NODE_PATH.
// CHROMIUM_PATH must point to a cached chromium headless shell.
// node apps/web/scripts/check-tool-return.mjs "$scratch/fixture/apps/web/dist"
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
assert(process.env.CHROMIUM_PATH, "Set CHROMIUM_PATH to the cached headless shell");
const root = resolve(process.argv[2]);
const origin = "https://directory.invalid";
const portrait = { width: 390, height: 844 };
const landscape = { width: 844, height: 390 };
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--disable-background-networking", "--disable-back-forward-cache"],
});
const errors = [];

async function directory(locale, javaScriptEnabled = true) {
  const context = await browser.newContext({
    viewport: portrait, hasTouch: true, javaScriptEnabled, offline: true, serviceWorkers: "block",
  });
  context.setDefaultTimeout(5000);
  const path = "/" + locale + "/tools/";
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || url.search || route.request().method() !== "GET") {
      errors.push("unexpected request");
      return route.abort();
    }
    if (url.pathname === path) return route.fulfill({ path: root + path + "index.html" });
    if (/^\/_astro\/[\w.-]+$/.test(url.pathname) || url.pathname === "/glyph.svg") {
      return route.fulfill({ path: root + url.pathname });
    }
    if (url.pathname === "/" + locale + "/" || /^\/[a-z-]+\/tools\/[a-z0-9-]+\/$/i.test(url.pathname)) {
      return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Fixture</title>" });
    }
    errors.push("unexpected path");
    return route.abort();
  });
  await context.addInitScript(() => {
    addEventListener("pageshow", () => { window.entry = history.state; });
  });
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(origin + path);
  if (javaScriptEnabled) await settle(page);
  return page;
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
  });
}

const results = page => page.locator("#results .result-item:not([hidden]) a");
async function filter(page) {
  await page.locator(".filter-details summary").tap();
  await page.selectOption("[name=category]", "sample");
  assert.equal(await results(page).count(), 24);
}

async function openProfile(page, card, keyboard) {
  const href = await card.getAttribute("href");
  await card.evaluate(link => link.scrollIntoView({ block: "center" }));
  if (keyboard) await card.press("Enter");
  else await card.locator("h3").tap();
  await page.waitForURL(origin + href);
  assert.equal(await page.title(), "Fixture");
}

async function back(page) {
  await page.goBack();
  await settle(page);
  assert.equal(await page.evaluate(() => performance.getEntriesByType("navigation")[0].type), "back_forward");
}

async function inView(card) {
  return card.evaluate(link => {
    const rect = link.getBoundingClientRect();
    return rect.height > 0 && rect.top >= document.querySelector(".header").getBoundingClientRect().bottom
      && rect.bottom <= innerHeight;
  });
}

// Replay the persisted lifecycle on a retained document. Chromium headless
// shell does not cache pages, so use the entry from a real navigation.
async function persistedReturn(page, interrupt = false) {
  await page.evaluate(interrupted => {
    dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    history.replaceState(window.entry, "");
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    if (interrupted) dispatchEvent(new WheelEvent("wheel"));
  }, interrupt);
  await settle(page);
}

async function retainedDocument() {
  const page = await directory("en");
  await filter(page);
  const card = results(page).nth(11);
  await openProfile(page, card, true);
  await back(page);
  assert(await card.evaluate(link => link.matches(":focus-visible")));

  // A cached document can still report its initial navigation type.
  const entry = await page.evaluate(() => window.entry);
  await page.goto(origin + "/en/tools/");
  await filter(page);
  await page.evaluate(saved => { window.entry = saved; }, entry);
  await card.focus();
  await settle(page);
  const before = await page.evaluate(() => {
    scrollBy(0, 60);
    window.focusEvents = 0;
    addEventListener("focusin", () => window.focusEvents++);
    return scrollY;
  });
  await persistedReturn(page);
  assert.deepEqual(await page.evaluate(() => [scrollY, window.focusEvents]), [before, 0]);

  await page.setViewportSize(landscape);
  await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
  await persistedReturn(page, true);
  assert(await page.evaluate(() => scrollY === 0 && document.activeElement === document.body));
  await persistedReturn(page);
  assert(await inView(card));
  assert(await card.evaluate(link => link === document.activeElement));

  await page.locator("#catalog-query").focus();
  await persistedReturn(page);
  assert(await page.locator("#catalog-query").evaluate(input => input === document.activeElement));
  await page.context().close();
}

async function unavailableResult() {
  for (const removed of [true, false]) {
    const page = await directory("de");
    await filter(page);
    await openProfile(page, results(page).nth(11), true);
    await page.addInitScript(remove => {
      // Change the returned catalog before the module indexes the rows.
      document.addEventListener("readystatechange", () => {
        const row = document.querySelector('[href="/de/tools/example-44/"]').closest("article");
        if (remove) row.remove();
        else row.dataset.category = "other";
      }, { once: true });
    }, removed);
    await back(page);
    assert.equal(await page.locator('[href="/de/tools/example-44/"]').isVisible(), false);
    assert.equal(await page.inputValue("[name=category]"), "sample");
    assert.equal(await results(page).count(), 23);
    assert(await page.evaluate(() => document.activeElement === document.body && history.state === null));
    await page.context().close();
  }
}

async function navigation() {
  const page = await directory("ja");
  const snapshot = () => page.evaluate(() => [location.href, history.length, history.state, history.scrollRestoration]);
  const initial = await snapshot();
  const query = page.locator("#catalog-query");
  await query.fill("ＳＡＬＥＳＦＯＲＣＥ");
  await query.press("Enter");
  const exact = page.locator('[href="/ja/tools/salesforce/"]');
  assert(await exact.evaluate(link => link.matches(":focus-visible")));
  assert.deepEqual(await snapshot(), initial);
  await page.keyboard.press("Enter");
  await page.waitForURL(origin + "/ja/tools/salesforce/");
  await back(page);
  assert(await exact.evaluate(link => link === document.activeElement));
  assert(await inView(exact));
  assert.deepEqual(await page.evaluate(() => window.entry), {
    ooligoToolReturn: { slug: "salesforce", keyboard: true, open: false },
  });
  assert.deepEqual(await page.evaluate(() => [document.cookie, localStorage.length, sessionStorage.length]), ["", 0, 0]);
  const after = await snapshot();
  assert.deepEqual(after, [initial[0], initial[1] + 1, null, initial[3]]);

  for (const modifiers of [["ControlOrMeta"], []]) {
    if (!modifiers.length) await exact.evaluate(link => link.target = "_blank");
    const [popup] = await Promise.all([page.context().waitForEvent("page"), exact.click({ modifiers })]);
    await popup.close();
    assert.deepEqual(await snapshot(), after);
  }
  await exact.evaluate(link => {
    link.removeAttribute("target");
    link.addEventListener("click", event => event.preventDefault(), { once: true });
  });
  await exact.click();
  assert.deepEqual(await snapshot(), after);
  await page.locator(".wordmark").click();
  await page.waitForURL(origin + "/ja/");
  await back(page);
  assert(await page.evaluate(() => window.entry === null && document.activeElement === document.body));
  await page.locator(".skip-link").press("Enter");
  assert.equal(page.url(), initial[0] + "#main");
  assert.equal(await page.evaluate(() => history.state), null);
  await page.evaluate(() => {
    history.replaceState = () => { throw new DOMException("Unavailable", "SecurityError"); };
  });
  await openProfile(page, exact, true);
  await back(page);
  assert.equal(page.url(), initial[0] + "#main");
  assert.equal(await page.evaluate(() => window.entry), null);
  await page.context().close();

  const plain = await directory("fr", false);
  assert.equal(await plain.locator(".filter-rail").isVisible(), false);
  await openProfile(plain, results(plain).nth(11), false);
  await plain.goBack();
  assert.equal(await results(plain).count(), 104);
  await plain.context().close();
}

try {
  const failures = [];
  for (const locale of ["en", "es", "de", "fr", "ja", "pt-BR"]) {
    const page = await directory(locale);
    const cards = results(page);
    assert(await page.evaluate(() => document.activeElement === document.body && scrollY === 0));
    await filter(page);
    await page.evaluate(() => history.replaceState({ other: 42 }, ""));
    for (const [index, keyboard] of [[11, false], [17, true]]) {
      const card = cards.nth(index);
      const href = await card.getAttribute("href");
      await openProfile(page, card, keyboard);
      if (keyboard) await page.setViewportSize(landscape);
      await back(page);
      assert.equal(await cards.count(), 24);
      assert.equal(await card.getAttribute("href"), href);
      const label = locale + (keyboard ? " keyboard rotated" : " touch");
      if (!await inView(card)) failures.push(label + " lost " + href);
      if (!await page.locator(".filter-details").evaluate(panel => panel.open)) failures.push(label + " collapsed");
      assert.deepEqual(await page.evaluate(() => history.state), { other: 42 });
      if (keyboard) {
        assert(await card.evaluate(link => link.matches(":focus-visible")), label);
        await page.keyboard.press("Tab");
        if (!await cards.nth(index + 1).evaluate(link => link.matches(":focus-visible"))) failures.push(label + " Tab");
      } else {
        assert(await page.evaluate(() => document.activeElement === document.body));
      }
    }
    await page.context().close();
  }
  assert.deepEqual(failures, []);
  console.log("Touch, keyboard and rotation passed in all six locales");
  await retainedDocument();
  await unavailableResult();
  await navigation();
  assert.deepEqual(errors, []);
  console.log("Persisted lifecycle, absent results, search privacy and native navigation passed");
} finally {
  await browser.close();
}
