import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const slug = "email-deliverability-monitor-n8n";
const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const root = "apps/web/public/artifacts/" + slug;
const flow = JSON.parse(read(root + "/" + slug + ".json"));
const nodes = new Map(flow.nodes.map((node) => [node.name, node]));
const params = (name) => nodes.get(name).parameters;
const prepare = "Prepare Gmail query";
const http = "HTTP — Postmaster Tools";
const normalize = "Gmail daily observations";
const evaluate = "Threshold Check (Code)";
const gate = "Dedup Gate (Static Data)";

// Evaluate only pure, local Code nodes from the shipped file. No n8n instance,
// transport, credential store or outbound node is available to this fixture.
function run(name, items = [], { sources = [], settings = {}, enableRead = false } = {}) {
  assert.ok([prepare, "Sample Gmail days", normalize, evaluate, gate, "Optional vendor checks"].includes(name));
  let code = params(name).jsCode;
  if (enableRead) {
    assert.equal(name, prepare);
    code = code.replace("const readGmail = false;", "const readGmail = true;");
  }
  const clock = "const Date = class extends globalThis.Date { static now(){return 1798862400000} constructor(...a){super(...(a.length ? a : [Date.now()]));} };";
  const script = new Script("(function() {" + clock + "\n" + code + "\n})()");
  const result = script.runInNewContext({
    $input: { all: () => items }, $env: settings,
    $: (node) => { assert.equal(node, prepare); return { itemMatching: (i) => ({ json: sources[i] }) }; },
  }, { timeout: 500, contextCodeGeneration: { strings: false, wasm: false } });
  return JSON.parse(JSON.stringify(result));
}

test("inactive graph, one offline trigger and no dangling, invalid or duplicated nodes", () => {
  assert.equal(flow.active, false);
  assert.equal(nodes.size, flow.nodes.length);
  assert.equal(new Set(flow.nodes.map((node) => node.id)).size, flow.nodes.length);
  const incoming = new Set();
  for (const [from, ports] of Object.entries(flow.connections)) {
    assert.ok(nodes.has(from));
    for (const edge of ports.main.flat()) {
      assert.ok(nodes.has(edge.node));
      assert.equal(edge.index, 0);
      assert.equal(edge.type, "main");
      incoming.add(edge.node);
    }
  }
  for (const node of flow.nodes) {
    if (node.type.endsWith(".httpRequest") && node.name !== http) assert.equal(node.disabled, true);
    const trigger = /\.(manualTrigger|webhook|emailReadImap|scheduleTrigger)$/.test(node.type);
    assert.equal(incoming.has(node.name), !trigger, node.name);
    if (trigger && !node.type.endsWith(".manualTrigger")) assert.equal(node.disabled, true);
    for (const credential of Object.values(node.credentials ?? {})) assert.match(credential.id, /^PLACEHOLDER_/);
    if (node.type.endsWith(".code")) new Script("(async function() {\n" + node.parameters.jsCode + "\n})");
  }
  const route = ["Offline preview", "Sample Gmail days", normalize, evaluate, gate];
  for (const [i, name] of route.slice(0, -1).entries()) {
    assert.deepEqual(flow.connections[name].main.flat().map((edge) => edge.node), [route[i + 1]]);
  }
  assert.deepEqual(run(prepare, [{ json: {} }]), []);
  assert.deepEqual(run("Optional vendor checks", [{ json: {} }]), []);
  const cases = run(evaluate, run(normalize, run("Sample Gmail days")));
  assert.deepEqual(cases.map(({ json }) => json.status), ["critical", "ok", "ops"]);
  assert.deepEqual(run(gate, cases), []);
  assert.deepEqual(run(gate, [{ json: { domain: "a.test", status: "critical" } }]), []);
  assert.match(params(gate).jsCode, /!enableOutbound \|\| \$execution\.mode !== 'production'/);
  assert.match(params(gate).jsCode, /j\.preview \|\| !j\.domain \|\| !\['alert', 'critical'\]\.includes\(j\.status\)/);
});

test("v2 request covers seven completed UTC dates across the new year and uses bounded pagination", () => {
  const request = params(http);
  assert.equal(request.method, "POST");
  assert.equal(request.url, "=https://gmailpostmastertools.googleapis.com/v2/domains/{{ $json.domain }}/domainStats:query");
  assert.equal(request.genericAuthType, "oAuth2Api");
  assert.equal(request.jsonBody, "={{ $json.query }}");
  assert.equal(request.options.response.response.fullResponse, true);
  const pagination = request.options.pagination.pagination;
  assert.equal(pagination.limitPagesFetched, true);
  assert.equal(pagination.maxRequests, 8);
  assert.deepEqual(pagination.parameters.parameters, [{ name: "pageToken", type: "body", value: "={{ $response.body.nextPageToken }}" }]);
  assert.match(pagination.completeExpression, /!\$response.body.nextPageToken/);
  const build = (...domains) => run(prepare, domains.map((domain) => ({ json: { domain } })), { enableRead: true });
  const result = build("One.test", "two.test");
  assert.equal(result[0].json.domain, "one.test");
  assert.equal(result[1].pairedItem.item, 1);
  assert.equal(result[0].json.rateUnit, "unverified");
  assert.deepEqual(result[0].json.query, {
    metricDefinitions: [{ name: "gmailSpam", baseMetric: { standardMetric: "SPAM_RATE" } }],
    timeQuery: { dateRanges: { dateRanges: [{ start: { year: 2026, month: 12, day: 26 }, end: { year: 2027, month: 1, day: 1 } }] } },
    aggregationGranularity: "DAILY", pageSize: 10,
  });
  assert.throws(() => build("one.test", "ONE.test"), /register/);
  assert.throws(() => build("outbound.example.com"), /register/);
  assert.throws(() => build("one.test/path"), /register/);
});

const one = { domain: "one.test", severity: "primary", rateUnit: "fraction" };
const two = { domain: "two.test", severity: "warmup", rateUnit: "percent" };
const point = (day, value) => ({
  date: day === 1 ? { year: 2027, month: 1, day } : { year: 2026, month: 12, day },
  metric: "gmailSpam", value: { doubleValue: value },
});
const page = (domainStats, nextPageToken) => ({ json: { statusCode: 200, body: { domainStats, nextPageToken } } });
const classify = (pages, sources = pages.map(() => one), settings) => run(evaluate, run(normalize, pages, { sources }), { settings }).map((row) => row.json);

test("linked responses keep domains distinct and collapse duplicate dates across pages", () => {
  const results = classify([
    page([point(1, 0.003)], "next"),
    page([{ ...point(1, 0), value: { floatValue: 0.2 } }]),
    page([point(31, 0.001), point(31, 0.001)]),
  ], [one, two, one]);
  assert.deepEqual(results.map((r) => [r.domain, r.severity, r.value, r.status, r.recentDays, r.rollingMean]), [
    ["one.test", "primary", 0.003, "critical", 2, 0.001], ["two.test", "warmup", 0.002, "alert", 1, null],
  ]);
  assert.equal(results[0].missingDays.length, 5);
  assert.equal(results[1].missingDays.length, 6);
});

test("missing, malformed, conflicting and partial responses stay unknown, never healthy", () => {
  const good = point(1, 0.004);
  for (const pages of [
    [page([])], [page([point(31, 0.1)])], [page([good], "next")],
    [page([good], "same"), page([good], "same"), page([good])],
    [page([good], "next"), { json: { statusCode: 403, body: { error: {} } } }],
    [{ json: { error: "timeout" } }], [page([good, point(1, 0.005)])],
    [page([{ ...good, name: "domains/two.test/domainStats/row" }])],
    [page([{ ...good, metric: "other" }])], [page([point(1, null)])],
    [page([point(1, "0.01")])], [page([point(1, 2)])], [page([point(32, 0)])],
    [page([{ ...good, value: { doubleValue: 0.002, floatValue: 0.001 } }])],
  ]) assert.equal(classify(pages)[0].status, "ops");
  const [unverified] = classify([page([good])], [{ ...one, rateUnit: "unverified" }]);
  assert.equal(unverified.status, "ops");
  assert.equal(unverified.rawByDate["2027-01-01"], 0.004);
  assert.equal(classify([page([point(1, 0)])])[0].status, "ok");
});

test("critical requires two observed dates among the latest three completed days", () => {
  const spike = point(1, 0.005);
  assert.equal(classify([page([spike, spike, point(29, 0)])])[0].status, "alert");
  assert.equal(classify([page([spike, point(30, 0)])])[0].status, "critical");
  assert.equal(classify([page([spike, point(30, 0)])], [one], { POSTMASTER_MIN_POINTS_FOR_CRITICAL: "3" })[0].status, "alert");
  assert.equal(classify([page([spike])], [one], { SPAM_RATE_ALERT_THRESHOLD: "bad" })[0].status, "ops");
});

test("the exported bundle and every guide agree on v2, review mode and local verification", () => {
  const manual = read(root + "/_README.md");
  const scope = "https://www.googleapis.com/auth/postmaster.traffic.readonly";
  for (const locale of ["en", "es", "pt-BR", "de", "fr", "ja"]) {
    const guide = read(`content/workflows/${locale}/${slug}.mdx`);
    assert.match(guide, /^human_tested: false$/m);
    for (const label of [slug + ".json", "Offline preview", evaluate, gate, prepare, scope,
      "SPAM_RATE", "domains.domainStats.query", "missingDays", "rateUnit", "rawByDate",
      "enableOtherChecks", "enableOutbound", "unverified", "fraction", "percent",
      "review.example", "quiet.example", "missing.example"]) {
      assert.ok(guide.includes(label), `${locale}: ${label}`);
      assert.ok(manual.includes(label), `manual: ${label}`);
    }
    assert.doesNotMatch(guide + manual + JSON.stringify(flow), /trafficStats|postmaster\.readonly|userReportedSpamRatio|domainReputation|ipReputations/);
    for (const match of guide.matchAll(/\]\(\/(?!\/)([^/]+)\//g)) assert.equal(match[1], locale);
  }
});
