import assert from "node:assert/strict";
import test from "node:test";
import { pricingLinkLabel, toolControls } from "./toolControls";
import { localeText, type LocaleCode } from "./config";

test("partial literal tables preserve translated labels and fall back to English", () => {
  const partial = { en: { title: "Tools" }, fr: { title: "Outils" } } as const;
  const title: "Tools" | "Outils" = localeText(partial, "fr").title;
  assert.equal(title, "Outils");
  assert.equal(localeText(partial, "ja"), partial.en);
});

test("optional copy falls back for missing values and preserves deliberate empty labels", () => {
  const copy: Partial<Record<LocaleCode, string>> & { en: string } = { en: "Tools", de: "", ja: undefined };
  const japanese: string = localeText(copy, "ja");
  assert.equal(japanese, "Tools");
  assert.equal(localeText(copy, "de"), "");
});

test("tool actions keep the product name intact and place it in the local word order", () => {
  const name = "A&B Pro";
  const actions = Object.fromEntries(
    Object.entries(toolControls).map(([locale, controls]) => [locale, controls.visit(name)]),
  );
  assert.deepEqual(actions, {
    en: "Visit A&B Pro", es: "Visitar A&B Pro", "pt-BR": "Visitar A&B Pro",
    fr: "Accéder à A&B Pro", de: "Zu A&B Pro", ja: "A&B Proのサイトを見る",
  });
});

test("quote requests opt in to a local action without relabeling published prices", () => {
  const quotes: Record<LocaleCode, string> = {
    en: "Request a quote", es: "Solicitar cotización", "pt-BR": "Pedir cotação",
    fr: "Demander un devis", de: "Angebot anfordern", ja: "見積もりを依頼",
  };
  for (const locale of Object.keys(toolControls) as LocaleCode[]) {
    const labels = toolControls[locale];
    assert.equal(pricingLinkLabel(labels, "quote"), quotes[locale]);
    assert.equal(pricingLinkLabel(labels), labels.priceLink);
    assert.equal(pricingLinkLabel(labels, "view"), labels.priceLink);
    assert.notEqual(labels.priceLink, quotes[locale]);
  }
});

test("pricing, referral and capability labels do not fall back to English", () => {
  for (const [locale, controls] of Object.entries(toolControls)) {
    if (locale === "en") continue;
    for (const field of ["pricing", "priceLink", "affiliate", "yes", "api", "breakdown", "month"] as const) {
      assert.notEqual(controls[field], toolControls.en[field], locale + " " + field);
    }
    assert.notEqual(controls.models["usage-based"], toolControls.en.models["usage-based"]);
    assert.notEqual(controls.dimensions.pricing_value, toolControls.en.dimensions.pricing_value);
  }
});
