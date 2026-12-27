import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import matter from "gray-matter";
import { locales, REPO_URL } from "./config";
import { contactByLocale, SUGGEST_TOOL_URL } from "./legal/contact";

const root = new URL("../../../../", import.meta.url);
const read = (file: string) => readFileSync(new URL(file, root), "utf8");

test("the public GitHub handoff sends only a template name and matches CONTRIBUTING", () => {
  const url = new URL(SUGGEST_TOOL_URL);
  assert.equal(url.origin + url.pathname, REPO_URL + "/issues/new");
  assert.deepEqual([...url.searchParams.keys()], ["template"]);
  assert.ok(read("CONTRIBUTING.md").includes(SUGGEST_TOOL_URL));
  const labels = locales.map(({ code }) => {
    const page = contactByLocale[code];
    assert.ok(page?.suggestToolLabel && page.lead && page.githubLinkLabel);
    return page.suggestToolLabel;
  });
  assert.equal(new Set(labels).size, locales.length);
});

test("the linked form asks for verifiable terms without a private contact field", () => {
  const name = new URL(SUGGEST_TOOL_URL).searchParams.get("template");
  const yaml = read(`.github/ISSUE_TEMPLATE/${name}`);
  const { body } = matter(`---\n${yaml}\n---\n`).data;
  const notice = body[0];
  const fields: {
    id: string;
    type: string;
    attributes: { value?: string; options?: string[] };
    validations: { required: boolean };
  }[] = body.slice(1);
  assert.equal(notice.type, "markdown");
  assert.match(notice.attributes.value, /public/i);
  assert.match(notice.attributes.value, /affiliate/i);
  assert.match(notice.attributes.value, /editorial review/i);
  assert.match(notice.attributes.value, /advertising is separate/i);
  assert.deepEqual(fields.map(field => field.id), [
    "product", "workflow", "relationship", "pricing-source", "free-access", "terms",
  ]);
  for (const field of fields) {
    assert.equal(field.validations.required, true);
    assert.equal(field.attributes.value, undefined);
  }
  const access = fields.find(field => field.id === "free-access");
  assert.ok(access?.type === "dropdown" && access.attributes.options);
  assert.match(access.attributes.options.join(" "), /ongoing.*trial.*no free.*unclear/i);
});
