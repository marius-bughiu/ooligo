import assert from "node:assert/strict";
import test from "node:test";
import { catalogMatcher, catalogText } from "./catalogSearch";

test("search terms match name and category together, in any order", () => {
  const tool = catalogText("Kustomer Customer-Support");
  assert.equal(catalogMatcher("  SUPPORT  kust ")(tool), true);
  assert.equal(catalogMatcher("support pricing")(tool), false);
  assert.equal(catalogMatcher("  ")(tool), true);
  assert.equal(catalogMatcher(".*")(tool), false);
});

test("folds Latin accents, combining marks, full-width and half-width forms", () => {
  assert.equal(catalogMatcher("Crème")(catalogText("CREME")), true);
  assert.equal(catalogMatcher("gestao")(catalogText("gesta\u0303o")), true);
  assert.equal(catalogMatcher("ｆｒｏｎｔ")(catalogText("Front")), true);
  assert.equal(catalogMatcher("ﾃﾞｰﾀ")(catalogText("データ")), true);
  assert.equal(catalogMatcher("テータ")(catalogText("データ")), false);
});
