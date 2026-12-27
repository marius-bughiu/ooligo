import assert from "node:assert/strict";
import test from "node:test";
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
