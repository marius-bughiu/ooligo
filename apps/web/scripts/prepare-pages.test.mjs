import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { preparePages } from "./prepare-pages.mjs";

const aliases = "/ /en/ 302\n/old /en/tools/clay/ 301\n";

function fixture(t, files) {
  const dist = mkdtempSync(join(tmpdir(), "ooligo-pages-"));
  t.after(() => rmSync(dist, { recursive: true, force: true }));
  for (const [file, contents] of Object.entries({ _redirects: aliases, _headers: "", ...files })) {
    const path = join(dist, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, contents);
  }
  return dist;
}

test("identical tool cards share one static target while all other assets and aliases stay intact", t => {
  const dist = fixture(t, {
    "og/en/tools/clay.svg": "Clay",
    "og/es/tools/clay.svg": "Clay",
    "og/pt-BR/tools/clay.svg": "Clay",
    "og/es/learn/clay.svg": "Clay",
    "es/tools/clay/index.html": "Página",
    "og.svg": "brand",
  });
  assert.deepEqual(preparePages(dist, 4), { assets: 4, removed: 2, rules: 2 });
  for (const locale of ["es", "pt-BR"]) {
    assert.ok(!existsSync(join(dist, "og", locale, "tools/clay.svg")));
  }
  const redirects = aliases + "\n/og/es/tools/* /og/en/tools/:splat 200\n/og/pt-BR/tools/* /og/en/tools/:splat 200\n";
  assert.equal(readFileSync(join(dist, "_redirects"), "utf8"), redirects);
  assert.equal(readFileSync(join(dist, "og/en/tools/clay.svg"), "utf8"), "Clay");
  assert.equal(readFileSync(join(dist, "og/es/learn/clay.svg"), "utf8"), "Clay");
  assert.equal(readFileSync(join(dist, "es/tools/clay/index.html"), "utf8"), "Página");
  assert.deepEqual(preparePages(dist), { assets: 4, removed: 0, rules: 0 });
  assert.equal(readFileSync(join(dist, "_redirects"), "utf8"), redirects);
});

test("a wildcard must never hide a translated card or substitute a different set of slugs", t => {
  const dist = fixture(t, {
    "og/en/tools/a.svg": "A", "og/en/tools/b.svg": "B",
    "og/de/tools/a.svg": "A", "og/de/tools/b.svg": "localized",
    "og/fr/tools/a.svg": "A", "og/fr/tools/c.svg": "B",
    "og/ja/tools/a.svg": "A",
  });
  assert.deepEqual(preparePages(dist), { assets: 7, removed: 0, rules: 0 });
  assert.equal(readFileSync(join(dist, "_redirects"), "utf8"), aliases);
  assert.equal(readFileSync(join(dist, "og/de/tools/b.svg"), "utf8"), "localized");
});

test("check the upload limit after deduplication and before changing any files", t => {
  const dist = fixture(t, {
    "og/en/tools/a.svg": "A",
    "og/es/tools/a.svg": "A",
    "index.html": "Home",
  });
  assert.throws(() => preparePages(dist, 1), /file limit exceeded: 2\/1/);
  assert.equal(readFileSync(join(dist, "_redirects"), "utf8"), aliases);
  assert.ok(existsSync(join(dist, "og/es/tools/a.svg")));
  assert.equal(preparePages(dist, 2).assets, 2);
});
