// After build-comparison-lineup-fixture.mjs, with cached Playwright on NODE_PATH:
// CHROMIUM_PATH=... node apps/web/scripts/check-comparison-lineups.mjs "$scratch/fixture/apps/web/dist"
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const root = resolve(process.argv[2]);
const origin = "https://lineups.invalid";
const widths = [320, 360, 390, 540, 541, 767, 768, 1280];
const labels = {
  en: ["mo", "usage-based", "free", "custom"],
  es: ["mes", "por uso", "gratis", "a medida"],
  "pt-BR": ["mês", "por uso", "grátis", "sob consulta"],
  de: ["Monat", "nach Verbrauch", "kostenlos", "auf Anfrage"],
  fr: ["mois", "à l’usage", "gratuit", "sur devis"],
  ja: ["月", "従量課金制", "無料", "個別見積もり"],
};

// The list clips overflow. Check the actual lines (including raw pricing
// notes) against each other and their row as well as checking page width.
async function layout(scale) {
  document.documentElement.style.fontSize = scale + "%";
  await document.fonts.ready;
  const problems = [];
  if (document.documentElement.scrollWidth > innerWidth) problems.push("page overflow");
  const list = document.querySelector(".ranked-list");
  if (list.scrollWidth > list.clientWidth) problems.push("list overflow");
  for (const row of document.querySelectorAll(".ranked-item")) {
    const name = row.querySelector(".ranked-name").textContent;
    const bounds = row.getBoundingClientRect();
    const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    const lines = [];
    for (let node; (node = walker.nextNode());) {
      if (!node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter(rect => rect.width && rect.height);
      if (!rects.length || !node.parentElement.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
        problems.push(name + " hidden " + node.textContent.trim());
      }
      for (const rect of rects) {
        if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1 ||
            rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1) {
          problems.push(name + " spills out of its row");
        }
        if (lines.some(line => Math.min(line.right, rect.right) - Math.max(line.left, rect.left) > 1 &&
            Math.min(line.bottom, rect.bottom) - Math.max(line.top, rect.top) > 2)) {
          problems.push(name + " overlapping text");
        }
      }
      lines.push(...rects);
    }
  }
  return problems;
}

const { chromium } = createRequire(import.meta.url)("playwright");
assert.match(process.env.CHROMIUM_PATH ?? "", /\/(chrome-headless-shell|headless_shell)$/, "Use a cached headless shell");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH, args: ["--disable-background-networking"],
});
try {
  const context = await browser.newContext({
    hasTouch: true, javaScriptEnabled: false, offline: true, serviceWorkers: "block",
  });
  const errors = [];
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin && !url.search && route.request().method() === "GET") {
      if (/^\/(en|es|pt-BR|de|fr|ja)\/vs\/(roundup|alternatives|pairwise)\/$/.test(url.pathname)) {
        return route.fulfill({ path: root + url.pathname + "index.html" });
      }
      if (/^\/_astro\/[\w.-]+\.(css|woff2)$/.test(url.pathname)) {
        return route.fulfill({ path: root + url.pathname });
      }
    }
    errors.push("unexpected request");
    return route.abort();
  });
  const page = await context.newPage();
  async function checkLayout(width, scale) {
    await page.setViewportSize({ width, height: 844 });
    const problems = await page.evaluate(layout, scale);
    if (problems.length) errors.push([new URL(page.url()).pathname, width, scale, ...new Set(problems)]);
  }
  for (const [locale, [month, model, free, custom]] of Object.entries(labels)) {
    const base = "/" + locale + "/vs/";
    const prices = ["$149/" + month + " · " + model, free];
    for (const type of ["roundup", "alternatives"]) {
      await page.goto(origin + base + type + "/");
      const rows = page.locator(".ranked-list > .ranked-item");
      assert(await page.evaluate(async () => {
        await document.fonts.ready;
        return [...document.fonts].some(font => font.status === "loaded" && font.family.includes("Geist"));
      }), "Expected the built stylesheet and local fonts");
      const values = await rows.evaluateAll(items => items.map(row => {
        const text = selector => row.querySelector(selector)?.textContent.trim().replace(/\s+/g, " ");
        return [
          text(".ranked-rank"), row.querySelector("a").getAttribute("href"), text(".pricing-label"),
          [...row.querySelectorAll(".chip")].map(chip => chip.textContent.trim()), text(".score-pill-value"),
          Boolean(text(".tool-status")),
        ];
      }));
      const tool = "/" + locale + "/tools/";
      assert.deepEqual(values, [
        ["1", tool + "meter/", prices[0], ["AI-NATIVE", "MCP"], type === "roundup" ? "7.5" : undefined, false],
        ["2", tool + "basic/", free, ["MCP"], undefined, false],
        ["3", tool + "annual/", undefined, ["AI-NATIVE"], type === "roundup" ? "10.0" : undefined, false],
        ["4", tool + "archived/", undefined, [], undefined, true],
        ["5", tool + "plain/", custom, [], undefined, false],
      ]);
      assert.match(await rows.nth(2).textContent(), /\$37 .{10}/);
      assert.doesNotMatch(await rows.nth(3).textContent(), /Expired offer|888/);
      for (const width of widths) {
        for (const scale of [100, 150, 200]) await checkLayout(width, scale);
      }
      if (locale === "de") {
        // Stress unbroken translations after checking the actual rendered values.
        await rows.first().evaluate(row => {
          row.querySelector(".pricing-model").textContent = "NutzungsabhängigePreisgestaltung";
          row.querySelector(".chip").textContent = "KI-Automatisierungsfunktionen";
        });
        await checkLayout(320, 200);
        await checkLayout(768, 100);
        await checkLayout(1280, 200);
      }
    }
    await page.goto(origin + base + "pairwise/");
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const cells = page.locator(".compare-table .pricing-label:visible");
      assert.deepEqual((await cells.allTextContents()).map(text => text.trim().replace(/\s+/g, " ")), prices);
    }
  }
  assert.equal(errors.length, 0, JSON.stringify(errors.slice(0, 3)));
  console.log("Both lineups passed at 8 widths and 3 text sizes, plus pairwise pricing in all six locales.");
} finally {
  await browser.close();
}
