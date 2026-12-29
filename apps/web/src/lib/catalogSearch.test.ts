import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import matter from "gray-matter";
import { catalogFocusTarget, catalogMatcher, catalogTaskMatcher, catalogText } from "./catalogSearch";
import { catalogTasks } from "./catalogTasks";
import { locales } from "./config";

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

test("Enter prefers a unique normalized name among visible matches only", () => {
  const first = { name: "Acme", category: "cafe-crm" };
  const exact = { name: "Café CRM" };
  const duplicate = { name: "Cafe-CRM" };
  const query = "  ＣＡＦＥ_ＣＲＭ  ";
  assert.equal(catalogFocusTarget([first, exact], query), exact);
  assert.equal(catalogFocusTarget([first, exact, duplicate], query), first);
  assert.equal(catalogFocusTarget([first, duplicate], query), duplicate);
  assert.equal(catalogFocusTarget([first, exact], "cafe"), first);
  assert.equal(catalogFocusTarget([first, exact], "crm cafe"), first);
  assert.equal(catalogFocusTarget([first, exact], ""), first);
  assert.equal(catalogFocusTarget([], query), undefined);
});

test("only complete, individual tasks match, including uncurated subcategories", () => {
  const task = catalogTaskMatcher([
    { name: "SmartKarrot", tasks: ["health-scoring", "customer-journey"] },
    { name: "AssemblyAI", tasks: ["speech-to-text", "voice-ai"] },
    { name: "Other", tasks: [] },
  ], catalogTasks.en);
  assert.deepEqual(task(" SPEECH_to–text "), {
    tag: "speech-to-text", label: "speech to text", localized: false,
  });
  assert.equal(task("health scoring")?.tag, "health-scoring");
  for (const q of ["", "AI", "text to speech", "health journey", "customer health scoring",
    "score customer health", "voice", "speech to text pricing", ".*"]) {
    assert.equal(task(q), undefined, q);
  }
});

test("exact brand lookups do not pick up other tools with a same-named tag", () => {
  const task = catalogTaskMatcher([
    { name: "Merge", tasks: ["data-integration"] },
    { name: "Google Workspace", tasks: [] },
    { name: "Other", tasks: ["merge", "google-workspace"] },
  ], catalogTasks.en);
  assert.equal(task("ＭＥＲＧＥ"), undefined);
  assert.equal(task("google workspace"), undefined);
  assert.equal(task("data integration")?.tag, "data-integration");
});

test("canonical and local phrases lead to the same task and localized explanation", () => {
  const tags = ["meeting-scheduling", "email-marketing", "churn-prediction", "customer-health-scoring"];
  const examples = {
    en: ["schedule meetings", "email marketing", "predict churn", "score customer health"],
    es: ["programar reuniones", "marketing por correo electronico", "prediccion de churn", "puntaje de salud del cliente"],
    "pt-BR": ["agendar reunioes", "e-mail marketing", "previsao de churn", "pontuacao de saude do cliente"],
    ja: ["会議の日程調整", "ﾒｰﾙﾏｰｹﾃｨﾝｸﾞ", "解約予測", "顧客ヘルススコア"],
    fr: ["planifier des reunions", "marketing par e-mail", "prediction de l'attrition", "score de sante client"],
    de: ["Meetings planen", "E-Mail-Marketing", "Abwanderungsprognose", "Kundengesundheit bewerten"],
  };
  for (const locale of Object.keys(examples) as (keyof typeof examples)[]) {
    const task = catalogTaskMatcher([{ name: "Example", tasks: tags }], catalogTasks[locale]);
    examples[locale].forEach((phrase, index) => {
      const match = task(phrase);
      assert.equal(match?.tag, tags[index], phrase);
      assert.equal(match?.localized, true);
      assert.deepEqual(match, task(tags[index].replaceAll("-", " ")));
    });
    if (locale !== "ja") assert.equal(task("解約予測"), undefined);
  }
});

test("localized phrases resolve to published tags without shadowing names or other tasks", () => {
  for (const { code } of locales) {
    const dir = new URL(`../../../../content/tools/${code}/`, import.meta.url);
    const rows = readdirSync(dir).filter(file => file.endsWith(".mdx")).map(file => {
      const { data } = matter(readFileSync(new URL(file, dir), "utf8"));
      return { name: data.name as string, tasks: (data.subcategories ?? []) as string[] };
    });
    const task = catalogTaskMatcher(rows, catalogTasks[code]);
    assert.deepEqual(rows.find(row => row.name === "SAGARIS")?.tasks, ["parallel-dialer", "crm"], code);
    assert.equal(task("crm")?.label, "CRM", code);
    const guide = new URL(`../../../../content/learn/${code}/parallel-dialing.mdx`, import.meta.url);
    const parallel = matter(readFileSync(guide, "utf8")).data.title;
    assert.equal(task(parallel)?.tag, "parallel-dialer", code);
    assert.deepEqual(task(parallel), task("parallel dialer"));
    const names = new Set(rows.map(row => catalogText(row.name)));
    for (const tag of new Set(rows.flatMap(row => row.tasks))) {
      const phrase = catalogText(tag);
      assert.equal(task(phrase)?.tag, names.has(phrase) ? undefined : tag, code + " " + tag);
    }
    for (const [tag, phrases] of Object.entries(catalogTasks[code])) {
      for (const phrase of phrases) {
        assert.deepEqual(task(phrase), { tag, label: phrases[0], localized: true }, code + " " + phrase);
      }
    }
  }
});
