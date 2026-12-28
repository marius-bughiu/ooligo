// Optional local Playwright check. Run npm run build:page -- tools/clay first,
// then node apps/web/scripts/check-ad-enquiry.mjs <printed-dist-path>.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
  const page = await browser.newPage({
    javaScriptEnabled, offline: true, serviceWorkers: "block", timezoneId: "America/Los_Angeles",
  });
  // Still December locally. Only the UTC calendar should determine the draft.
  await page.clock.setFixedTime(new Date("2028-01-01T00:01:00Z"));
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
  const url = origin + "/" + locale + "/advertise/";
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  const links = page.locator(".adv-cta-link");
  const card = page.locator("#ad-enquiry");
  const toggle = card.locator("summary");
  const disclosure = card.locator("details");
  const address = card.locator("button[data-placement]");
  const format = card.locator("#ad-format");
  const targetPage = card.locator("#ad-page");
  const language = card.locator("#ad-language");
  const month = card.locator("#ad-month");
  const preview = card.locator("#ad-preview");
  assert.ok(await toggle.isVisible(), "missing webmail disclosure");
  assert.equal(await format.isVisible(), javaScriptEnabled, "optional draft controls");
  await toggle.press("Enter");
  const fields = card.locator("textarea");
  assert.equal(await fields.count(), 2);

  async function verify(placement, target, includeLanguage = false, includeMonth = false) {
    await page.waitForFunction(value => document.querySelector(".adv-cta-link").dataset.placement === value, placement);
    const mail = new URL(await links.first().getAttribute("href"));
    assert.equal(mail.protocol, "mailto:");
    assert.equal(await links.last().getAttribute("href"), mail.href);
    const subject = mail.searchParams.get("subject");
    const body = mail.searchParams.get("body");
    assert.equal(subject, placement === "general" ? "Ad placement enquiry" :
      "Ad placement — " + placement + (target ? " (" + target + ")" : ""));
    const values = [
      placement === "general" ? "____" : await page.locator("#" + placement + " th").innerText(),
      target ?? "____", includeLanguage ? locale : "____",
      includeMonth ? "2028-02-01" : "____", includeMonth ? "2028-02-29" : "____",
    ];
    const labels = JSON.parse(await card.getAttribute("data-draft")).labels;
    assert.deepEqual(body.split("\r\n"), values.map((value, i) => labels[i] + " " + value));
    assert.doesNotMatch(body, /hidden/);
    assert.equal(await fields.first().inputValue(), subject);
    assert.equal(await fields.last().inputValue(), body.replaceAll("\r\n", "\n"));
    for (const slot of ["tool-sidebar", "vertical-banner"]) {
      const sample = page.locator(`.adv-preview a[data-placement="${slot}"]`);
      const href = await sample.getAttribute("href");
      if (slot === placement) assert.equal(href, mail.href);
      else {
        assert.equal(new URL(href).searchParams.get("subject"), "Ad placement — " + slot);
        assert.equal(new URL(href).searchParams.get("body").match(/____/g).length, 4);
      }
    }
    if (javaScriptEnabled) {
      assert.equal(await format.inputValue(), placement === "general" ? "" : placement);
      assert.equal(await targetPage.inputValue(), target ?? "");
      assert.equal(await language.isChecked(), includeLanguage);
      assert.equal(await month.isChecked(), includeMonth);
      assert.equal(await language.isVisible(), !!target);
      assert.equal(await month.isVisible(), !!target);
      assert.equal(await preview.isVisible(), !!target);
      if (target) {
        const tool = placement === "tool-sidebar";
        const label = await targetPage.locator("option:checked").textContent();
        assert.equal(label, `${tool ? "Clay" : "RevOps"} (${target})`);
        assert.ok((await language.locator("..").innerText()).includes(`(${locale})`));
        assert.equal(await card.locator("#ad-dates").innerText(), "2028-02-01 – 2028-02-29");
        const path = `/${locale}/${tool ? "tools" : "r"}/${target}/`;
        assert.equal(await preview.getAttribute("href"), path + (tool ? "#tool-ad-placement" : ""));
        const html = readFileSync(root + path + "index.html", "utf8");
        assert.ok(html.includes(`data-placement="${placement}"`));
        if (tool) {
          assert.ok(html.includes('id="tool-ad-placement"'));
          assert.equal(await page.locator("#tool-example").getAttribute("href"), await preview.getAttribute("href"));
        }
      } else assert.equal(await preview.getAttribute("href"), null);
    }
    assert.ok(await card.evaluate(el => document.documentElement.scrollWidth <= innerWidth &&
      [...el.querySelectorAll("summary, textarea, button")].every(node => node.scrollWidth <= node.clientWidth + 1)));
    assert.ok(await fields.evaluateAll(nodes => nodes.every(node =>
      node.readOnly && node.labels[0]?.textContent.trim() && node.scrollHeight <= node.clientHeight + 1)));
    return [subject, body];
  }

  let draft = await verify("general");
  if (javaScriptEnabled) {
    assert.ok(await targetPage.isDisabled());
    await format.focus();
    await format.selectOption("tool-sidebar");
    await verify("tool-sidebar");
    await page.keyboard.press("Tab");
    assert.ok(await targetPage.evaluate(el => el === document.activeElement));
    await targetPage.pressSequentially("clay");
    await verify("tool-sidebar", "clay");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await verify("tool-sidebar", "clay", true);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    draft = await verify("tool-sidebar", "clay", true, true);
    assert.equal(page.url(), url);
    await toggle.focus();
  }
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
    await page.goto(url + "#tool-sidebar/clay");
    await verify("general");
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

  await format.selectOption("vertical-banner");
  await verify("vertical-banner");
  await targetPage.selectOption("revops");
  await month.press("Space");
  await verify("vertical-banner", "revops", false, true);
  await language.press("Space");
  const vertical = await verify("vertical-banner", "revops", true, true);
  for (const button of await buttons.all()) await button.press("Enter");
  assert.deepEqual(await page.evaluate(() => window.enquiryTest.writes), [...draft, ...vertical]);
  assert.deepEqual(await page.evaluate(() => window.enquiryTest.events), []);
  await targetPage.selectOption("");
  await verify("vertical-banner");
  await format.selectOption("");
  await verify("general");

  await page.goto(url + "#tool-sidebar/clay");
  await verify("tool-sidebar", "clay");
  await language.press("Space");
  await month.press("Space");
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
  assert.deepEqual(await page.evaluate(() => window.enquiryTest.writes), [...draft, ...vertical, ...updated, email]);
  for (const placement of ["tool-sidebar", "vertical-banner"]) {
    await page.goto(url + "#" + placement);
    await verify(placement);
  }
  for (const hash of [
    "tool-sidebar/clay%0D%0ABcc%3Ahidden", "tool-sidebar/revops", "vertical-banner/clay",
    "tool-sidebar/not-a-published-example", "vertical-banner/missing",
  ]) {
    await page.goto(url + "#" + hash);
    await verify("general");
  }
  assert.deepEqual(await page.evaluate(() => window.enquiryTest.events),
    ["copy", "email"].map(action => ["ad_enquiry", { locale, action, placement: "vertical-banner" }]));
  // Input outside the fragment must not affect the draft.
  await page.goto(url + "?ignored=hidden#tool-sidebar/clay");
  await toggle.press("Enter");
  await verify("tool-sidebar", "clay");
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
