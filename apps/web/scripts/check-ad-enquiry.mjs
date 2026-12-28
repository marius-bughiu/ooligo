// Optional local Playwright check. Run npm run build:page -- tools/clay first,
// then node apps/web/scripts/check-ad-enquiry.mjs <printed-dist-path>.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

assert(process.argv[2], "Pass the output directory from build:page");
const root = resolve(process.argv[2]);
const origin = "https://ads.invalid";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--host-resolver-rules=MAP * ~NOTFOUND"],
});

async function rateSheet(javaScriptEnabled) {
  const page = await browser.newPage({ javaScriptEnabled, offline: true, serviceWorkers: "block" });
  page.setDefaultTimeout(5000);
  await page.context().route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const name = decodeURIComponent(url.pathname);
    if (url.origin !== origin || name.includes("..") || request.method() !== "GET") return route.abort();
    const path = root + name + (name.endsWith("/") ? "index.html" : "");
    await route.fulfill({ path }).catch(() => route.abort());
  });
  await page.addInitScript(() => {
    window.enquiryTest = { events: [], writes: [], allowCopy: false };
    window.ooligoTrack = (...args) => window.enquiryTest.events.push(args);
    Object.defineProperty(navigator, "clipboard", { value: {
      async writeText(value) {
        if (!window.enquiryTest.allowCopy) throw new Error("Denied");
        window.enquiryTest.writes.push(value);
      },
    } });
    document.addEventListener("click", event => {
      if (event.target.closest('a[href^="mailto:"]')) event.preventDefault();
    }, true);
  });
  return page;
}

async function check(page, locale, javaScriptEnabled) {
  const url = origin + "/" + locale + "/advertise/?ignored=hidden";
  await page.goto(url + "#tool-sidebar/clay");
  await page.evaluate(() => document.fonts.ready);
  const links = page.locator(".adv-cta-link");
  const card = page.locator("#ad-enquiry");
  const toggle = card.locator("summary");
  const disclosure = card.locator("details");
  const address = card.locator("button[data-placement]");
  assert.ok(await toggle.isVisible(), "missing webmail disclosure");
  await toggle.press("Enter");
  const fields = card.locator("textarea");
  assert.equal(await fields.count(), 2);

  async function verify(placement, target) {
    await page.waitForFunction(value => document.querySelector(".adv-cta-link").dataset.placement === value, placement);
    const mail = new URL(await links.first().getAttribute("href"));
    assert.equal(mail.protocol, "mailto:");
    assert.equal(await links.last().getAttribute("href"), mail.href);
    const subject = mail.searchParams.get("subject");
    const body = mail.searchParams.get("body");
    assert.equal(subject, placement === "general" ? "Ad placement enquiry" :
      "Ad placement — " + placement + (target ? " (" + target + ")" : ""));
    assert.equal(body.split("\r\n").length, 5);
    assert.ok(body.split("\r\n")[1].endsWith(target ?? "____"));
    assert.doesNotMatch(body, /hidden/);
    assert.equal(await fields.first().inputValue(), subject);
    assert.equal(await fields.last().inputValue(), body.replaceAll("\r\n", "\n"));
    if (placement !== "general") {
      const preview = page.locator(`.adv-preview a[data-placement="${placement}"]`);
      assert.equal(await preview.getAttribute("href"), mail.href);
    }
    assert.ok(await card.evaluate(el => document.documentElement.scrollWidth <= innerWidth &&
      [...el.querySelectorAll("summary, textarea, button")].every(node => node.scrollWidth <= node.clientWidth + 1)));
    assert.ok(await fields.evaluateAll(nodes => nodes.every(node =>
      node.readOnly && node.labels[0]?.textContent.trim() && node.scrollHeight <= node.clientHeight + 1)));
    return [subject, body];
  }

  const draft = javaScriptEnabled ? await verify("tool-sidebar", "clay") : await verify("general");
  // Tab through the controls. Without clipboard access the actual text must
  // be selected in the focused field, ready for a native Copy command.
  for (const field of await fields.all()) {
    await page.keyboard.press("Tab");
    if (javaScriptEnabled) {
      await page.keyboard.press("Enter");
      assert.equal(await field.evaluate(node => node.parentElement.querySelector('[role="status"]').textContent),
        await disclosure.getAttribute("data-manual"));
    } else await page.keyboard.press("ControlOrMeta+a");
    assert.ok(await field.evaluate(node => document.activeElement === node &&
      node.selectionStart === 0 && node.selectionEnd === node.value.length));
  }
  if (!javaScriptEnabled) {
    assert.equal(await card.locator("button:visible").count(), 0);
    return;
  }
  const buttons = disclosure.locator("button");
  await address.press("Enter");
  assert.deepEqual(await page.evaluate(() => window.enquiryTest.events), []);
  await page.evaluate(() => { window.enquiryTest.allowCopy = true; });
  for (const button of await buttons.all()) {
    await button.press("Space");
    assert.equal(await disclosure.locator('[role="status"]:not(:empty)').textContent(),
      await disclosure.getAttribute("data-copied"));
  }
  assert.deepEqual(await page.evaluate(() => window.enquiryTest.writes), draft);
  assert.deepEqual(await page.evaluate(() => window.enquiryTest.events), []);

  await page.goto(url + "#vertical-banner/revops");
  const updated = await verify("vertical-banner", "revops");
  assert.deepEqual(await card.locator('details [role="status"]').allTextContents(), ["", ""]);
  await page.goBack();
  await verify("tool-sidebar", "clay");
  await page.goForward();
  await verify("vertical-banner", "revops");
  for (const button of await buttons.all()) await button.press("Enter");
  await address.press("Enter");
  await links.first().press("Enter");
  const email = new URL(await links.first().getAttribute("href")).pathname;
  assert.deepEqual(await page.evaluate(() => window.enquiryTest.writes), [...draft, ...updated, email]);
  for (const placement of ["tool-sidebar", "vertical-banner"]) {
    await page.goto(url + "#" + placement);
    await verify(placement);
  }
  await page.goto(url + "#tool-sidebar/clay%0D%0ABcc%3Ahidden");
  await verify("general");
  assert.deepEqual(await page.evaluate(() => window.enquiryTest.events),
    ["copy", "email"].map(action => ["ad_enquiry", { locale, action, placement: "vertical-banner" }]));
}

try {
  for (const javaScriptEnabled of [true, false]) {
    const page = await rateSheet(javaScriptEnabled);
    for (const [width, height] of [[320, 680], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      for (const locale of ["en", "es", "pt-BR", "ja", "fr", "de"]) {
        await check(page, locale, javaScriptEnabled);
        console.log(locale, width, javaScriptEnabled ? "JS" : "no JS", "passed");
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
