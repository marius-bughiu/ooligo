import assert from "node:assert/strict";
import { onRequestPost } from "../../functions/api/subscribe";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import vm from "node:vm";
import { getViteConfig } from "astro/config";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { createServer } from "vite";
import { advertiseByLocale, advertisePage } from "./advertiseStrings";
import { locales } from "./config";
import {
  toolExample, ADS_CONTACT_EMAIL, adEnquiryDraft, adEnquiryFromHash, adEnquiryMailto,
  adEnquirySelection, nextUtcMonth, enquiryCopy, copyAdAddress,
} from "./ads";
import { analyticsConfig, copySampleCommand, engagementPayload, initializeAnalytics, installEngagementControls, sendEngagement } from "./engagement";

const enDraft = enquiryCopy(advertiseByLocale.en);
const origin = "https://ooligo.com";
const workflow = { workflow_slug: "lead-enrichment-clay-claude", locale: "ja", placement: "sample" };

test("rate-sheet previews keep the enquiry link without a self-link that clears the target", async (t) => {
  const root = resolve(import.meta.dirname, "../..");
  const config = getViteConfig({
    server: { middlewareMode: true, ws: false, watch: null },
    resolve: { alias: { "~": resolve(root, "src") } },
  }, { root, configFile: false });
  const vite = await createServer(await config({ command: "serve", mode: "test" }));
  t.after(() => vite.close());
  const { default: AdSlot } = await vite.ssrLoadModule("/src/components/AdSlot.astro");
  const container = await AstroContainer.create();
  for (const placement of ["tool-sidebar", "vertical-banner"] as const) {
    const html = await container.renderToString(AdSlot, { props: { placement, locale: "en" } });
    const links = html.match(/<a\b[^>]*>/g) ?? [];
    assert.equal(links.length, 1, placement);
    const href = links[0].match(/href="([^"]+)"/)?.[1]?.replace(/&(?:amp|#38);/g, "&");
    assert.equal(href, adEnquiryMailto({ placement }, enDraft));
  }
});

test("the rate sheet accepts only its own published slots and targets", () => {
  const targets = { "tool-sidebar": ["clay"], "vertical-banner": ["revops"] };
  for (const [hash, subject] of [
    ["#tool-sidebar/clay", "Ad placement — tool-sidebar (clay)"],
    ["#vertical-banner/revops", "Ad placement — vertical-banner (revops)"],
    ["#vertical-banner", "Ad placement — vertical-banner"],
  ]) {
    const url = new URL(adEnquiryMailto(adEnquiryFromHash(hash, targets), enDraft));
    assert.equal(url.pathname, ADS_CONTACT_EMAIL);
    assert.deepEqual([...url.searchParams.keys()], ["subject", "body"]);
    assert.equal(url.searchParams.get("subject"), subject);
    assert.equal(analyticsConfig(`${origin}/ja/advertise/${hash}`)?.page_location, `${origin}/ja/advertise/`);
  }
  for (const hash of [
    "", "#unknown", "#__proto__/clay", "#tool-sidebar/", "#tool-sidebar/revops", "#vertical-banner/clay",
    "#tool-sidebar/unpublished", "#tool-sidebar/clay/extra", "#tool-sidebar/clay?bcc=test@example.com",
    "#tool-sidebar/clay%0D%0ABcc%3Aother@example.com", "#vertical-banner/https://example.com/",
  ]) {
    assert.equal(adEnquiryFromHash(hash, targets), undefined);
  }
  assert.equal(new URL(adEnquiryMailto(undefined, enDraft)).searchParams.get("subject"), "Ad placement enquiry");
});

test("the optional month includes both UTC boundaries or leaves both blank", () => {
  for (const [at, first, last] of [
    ["2026-12-31T23:59:59.999Z", "2027-01-01", "2027-01-31"],
    ["2027-01-31T23:59:59Z", "2027-02-01", "2027-02-28"],
    ["2027-12-31T18:00:00-08:00", "2028-02-01", "2028-02-29"],
    ["2028-02-29T00:00:00Z", "2028-03-01", "2028-03-31"],
    ["2028-04-01T00:00:00+02:00", "2028-04-01", "2028-04-30"],
    ["2100-01-31T00:00:00Z", "2100-02-01", "2100-02-28"],
  ]) {
    assert.deepEqual(nextUtcMonth(new Date(at)), { first, last });
  }
  for (const at of [new Date(NaN), new Date("9999-12-01"), new Date(8.64e15)]) {
    assert.equal(nextUtcMonth(at), undefined);
  }
});

test("only a matching published page can add the current language and month to both paths", () => {
  const targets = { "tool-sidebar": ["sample-tool"], "vertical-banner": ["sample-hub"] };
  const month = nextUtcMonth(new Date("2028-01-31T12:00Z"));
  for (const { code } of locales) {
    const page = advertisePage(code);
    const copy = enquiryCopy(page);
    const scope = { language: code, month };
    for (const label of Object.values(page.picker)) assert.ok(label.trim(), code);
    for (const [slot, slug] of [
      ["tool-sidebar", "sample-hub"], ["vertical-banner", "sample-tool"], ["tool-sidebar", "missing"],
      ["vertical-banner", ""], ["tool-sidebar/sample-tool", "sample-tool"], ["toString", "sample-hub"],
    ]) {
      assert.equal(adEnquirySelection(slot, slug, targets, scope), undefined);
    }
    for (const placement of ["tool-sidebar", "vertical-banner"] as const) {
      const target = targets[placement][0];
      assert.equal(adEnquirySelection(placement, target, { ...targets, [placement]: [] }, scope), undefined);
      assert.equal(adEnquiryDraft(adEnquirySelection(placement, undefined, targets, scope), copy).mailto,
        adEnquiryMailto({ placement }, copy));
      const choice = adEnquirySelection(placement, target, targets, scope);
      const draft = adEnquiryDraft(choice, copy);
      const mail = new URL(draft.mailto);
      const values = [copy[placement], target, code, "2028-02-01", "2028-02-29"];
      assert.deepEqual(draft.body.split("\r\n"), page.draftFields.map((label, i) => `${label} ${values[i]}`));
      assert.equal(mail.searchParams.get("body"), draft.body);
      assert.equal(mail.searchParams.get("subject"), draft.subject);
      assert.equal(draft.subject, adEnquiryDraft({ placement, target }, copy).subject);
    }
  }
});

test("sponsor drafts ask for pages, languages and both UTC dates without implying a booking", () => {
  const drafts = new Set<string>();
  for (const { code } of locales) {
    const page = advertisePage(code);
    assert.match(page.ctaBody, /UTC/);
    assert.ok(page.faqs.some(faq => faq.a.some(answer => answer.includes("UTC"))));
    for (const choice of [undefined, { placement: "vertical-banner" }, { placement: "tool-sidebar", target: "clay" }] as const) {
      const url = new URL(adEnquiryMailto(choice, enquiryCopy(page)));
      assert.equal(url.protocol, "mailto:");
      assert.equal(url.pathname, ADS_CONTACT_EMAIL);
      assert.deepEqual([...url.searchParams.keys()], ["subject", "body"]);
      assert.doesNotMatch(url.href, /run-of-site/);
      const body = url.searchParams.get("body")!;
      const fields = body.split("\r\n");
      assert.equal(fields.length, 5);
      assert.ok(fields[3].includes("UTC") && fields[4].includes("UTC"));
      assert.equal(body.includes("clay"), choice?.placement === "tool-sidebar");
      if (choice) assert.ok(fields[0].endsWith(page.placements[choice.placement].name));
      else drafts.add(body);
      assert.equal(fields.filter(line => line.endsWith("____")).length, !choice ? 5 : choice.placement === "tool-sidebar" ? 3 : 4);
    }
  }
  assert.equal(drafts.size, locales.length);
});

test("webmail matches the decoded mail link for every locale and ignores unlisted selections", () => {
  const targets = { "tool-sidebar": ["sample-tool"], "vertical-banner": ["sample-hub"] };
  for (const { code } of locales) {
    const page = advertisePage(code);
    const copy = enquiryCopy(page);
    const general = adEnquiryDraft(undefined, copy);
    for (const label of Object.values(page.webmail)) assert.ok(label.trim(), code);
    for (const hash of ["#tool-sidebar/sample-hub", "#vertical-banner/unknown", "#tool-sidebar/sample-tool%0D%0ABcc%3Ahidden"]) {
      assert.deepEqual(adEnquiryDraft(adEnquiryFromHash(hash, targets), copy), general);
    }
    for (const hash of ["", "#tool-sidebar", "#vertical-banner", "#tool-sidebar/sample-tool", "#vertical-banner/sample-hub"]) {
      const choice = adEnquiryFromHash(hash, targets);
      if (hash) assert.ok(choice, hash);
      const draft = adEnquiryDraft(choice, copy);
      const link = new URL(adEnquiryMailto(choice, copy));
      assert.equal(draft.subject, link.searchParams.get("subject"));
      assert.equal(draft.body, link.searchParams.get("body"));
      const values = [choice ? copy[choice.placement] : "____", choice?.target ?? "____", "____", "____", "____"];
      assert.deepEqual(draft.body.split("\r\n"), page.draftFields.map((label, i) => `${label} ${values[i]}`));
    }
  }
});

test("ad intent allows only known locales, placements and actions, never targets or private fields", () => {
  for (const locale of ["en", "es", "pt-BR", "de", "fr", "ja"]) {
    for (const placement of ["general", "tool-sidebar", "vertical-banner"]) {
      for (const action of ["email", "copy"]) {
        const fields = { locale, placement, action };
        assert.deepEqual(engagementPayload("ad_enquiry", {
          ...fields, email: "private@example.com", href: "https://example.com/?token=secret",
          workflow_slug: "private", target: "clay", text: "private message",
        }), fields);
      }
    }
  }
  for (const field of ["locale", "placement", "action"]) {
    for (const value of [undefined, "private@example.com", "https://example.com/", "message", ["email"]]) {
      assert.equal(engagementPayload("ad_enquiry", {
        locale: "fr", placement: "general", action: "email", [field]: value,
      }), undefined);
    }
  }
});

test("one ad intent per email click or successful copy, even with repeated setup or pending clicks", async (t) => {
  class Control {
    dataset: Record<string, string> = { placement: "tool-sidebar" };
    closest() { return this; }
  }
  class Link extends Control { protocol = "mailto:"; }
  const dom = { Element: Control, HTMLAnchorElement: Link };
  for (const [key, value] of Object.entries(dom)) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => { if (prior) Object.defineProperty(globalThis, key, prior); else Reflect.deleteProperty(globalThis, key); });
  }
  const events: unknown[][] = [];
  const listeners: ((event: { target: Control }) => Promise<void>)[] = [];
  const doc = {
    documentElement: { dataset: {}, lang: "ja" },
    addEventListener(_name: string, handler: typeof listeners[number]) { listeners.push(handler); },
  } as unknown as Document;
  const clipboard: Pick<Clipboard, "writeText"> = { writeText: async () => { throw new Error("blocked"); } };
  const win = {
    navigator: { clipboard },
    document: doc,
    ooligoTrack: (...args: unknown[]) => events.push(args),
  } as unknown as Window;
  installEngagementControls(doc, win);
  installEngagementControls(doc, win);
  assert.equal(listeners.length, 1);
  const click = (target: Control) => listeners[0]!({ target });
  const link = new Link();
  await click(link);
  link.dataset.ooligoEvent = "ad_enquiry";
  await click(link);
  const button = { dataset: { placement: "tool-sidebar" }, disabled: false } as unknown as HTMLButtonElement;
  await copyAdAddress(button, win);
  assert.equal(button.disabled, false);
  assert.deepEqual(events, [["ad_enquiry", { locale: "ja", placement: "tool-sidebar", action: "email" }]]);
  let written = "";
  clipboard.writeText = async (text: string) => { written = text; };
  const pending = copyAdAddress(button, win);
  assert.equal(events.length, 1);
  await Promise.all([pending, copyAdAddress(button, win)]);
  assert.equal(written, ADS_CONTACT_EMAIL);
  assert.deepEqual(events.slice(1), [["ad_enquiry", { locale: "ja", placement: "tool-sidebar", action: "copy" }]]);
});

test("analytics never initializes on local builds, preview domains or another origin", () => {
  for (const href of ["http://localhost:4321/en/", "https://ooligo.pages.dev/en/", "https://www.ooligo.com/en/", "http://ooligo.com/en/"]) {
    const browser = { location: new URL(href) } as unknown as Window;
    initializeAnalytics(browser, { createElement: () => assert.fail("must not load analytics") } as unknown as Document);
    assert.equal(browser.gtag, undefined);
    assert.equal(browser.dataLayer, undefined);
  }
});

test("debug mode is opt-in and page-only; attribution survives removing the debug flag", () => {
  const config = analyticsConfig(`${origin}/en/?utm_source=newsletter&utm_medium=email&utm_campaign=demo&gclid=test-click&analytics_debug=1#run-example`)!;
  const page = new URL(String(config.page_location));
  assert.equal(config.debug_mode, true);
  assert.equal(page.searchParams.get("utm_source"), "newsletter");
  assert.equal(page.searchParams.get("utm_medium"), "email");
  assert.equal(page.searchParams.get("utm_campaign"), "demo");
  assert.equal(page.searchParams.get("gclid"), "test-click");
  assert.equal(page.searchParams.has("analytics_debug"), false);
  assert.equal(page.hash, "");
  for (const suffix of ["", "?analytics_debug=0", "?analytics_debug=true"]) {
    assert.equal("debug_mode" in analyticsConfig(`${origin}/en/${suffix}`)!, false);
  }
});

test("production bootstrap exposes gtag and the event sender outside its module scope", () => {
  const scripts: { src: string; async: boolean }[] = [];
  const browser = { location: new URL(`${origin}/en/?analytics_debug=1`) } as unknown as Window;
  const doc = { createElement: () => ({}), head: { appendChild: (script: { src: string; async: boolean }) => scripts.push(script) } } as unknown as Document;
  initializeAnalytics(browser, doc);
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0]?.src, "https://www.googletagmanager.com/gtag/js?id=G-W6BZJ1Q021");
  assert.equal(scripts[0]?.async, true);
  const queued = browser.dataLayer!.map(args => Array.from(args as ArrayLike<unknown>));
  assert.equal(queued[0]?.[0], "js");
  assert.deepEqual(queued[1], ["config", "G-W6BZJ1Q021", { page_location: `${origin}/en/`, debug_mode: true }]);
  assert.equal(browser.ooligoTrack?.("sample_feedback", { ...workflow, response: "worked" }), true);
  assert.equal(browser.dataLayer!.length, 3);
});

test("custom payloads accept controlled choices and discard private or arbitrary fields", () => {
  const payload = engagementPayload("sample_feedback", { ...workflow, response: "got_stuck", email: "private@example.com", href: "https://example.com/?token=secret", free_text: "private message" });
  assert.deepEqual(payload, { ...workflow, response: "got_stuck" });
  assert.equal(engagementPayload("sample_completed", workflow), undefined);
  assert.equal(engagementPayload("sample_feedback", { ...workflow, response: "private message" }), undefined);
  assert.equal(engagementPayload("artifact_copy", { ...workflow, workflow_slug: "user@example.com" }), undefined);
  assert.equal(engagementPayload("artifact_copy", { ...workflow, locale: "secret" }), undefined);
  assert.equal(engagementPayload("artifact_download_click", { ...workflow, download_kind: "completed" }), undefined);
});

test("analytics absence, nonproduction hosts and exceptions fail harmlessly", () => {
  const input = { ...workflow, response: "worked" };
  assert.equal(sendEngagement(origin, undefined, "sample_feedback", input), false);
  assert.equal(sendEngagement("http://localhost:4321", () => assert.fail("no local event"), "sample_feedback", input), false);
  assert.equal(sendEngagement(origin, () => { throw new Error("blocked"); }, "sample_feedback", input), false);
});

test("command-copy success waits for the clipboard; failures never count", async () => {
  let resolveCopy: () => void = () => {};
  let events = 0;
  const pending = copySampleCommand({ writeText: text => {
    assert.equal(text, "python3 pipeline.py demo");
    return new Promise<void>(resolve => { resolveCopy = resolve; });
  } }, () => { events++; });
  assert.equal(events, 0);
  resolveCopy();
  assert.equal(await pending, true);
  assert.equal(events, 1);
  assert.equal(await copySampleCommand({ writeText: async () => { throw new Error("denied"); } }, () => { events++; }), false);
  assert.equal(await copySampleCommand(undefined, () => { events++; }), false);
  assert.equal(events, 1);
  assert.equal(await copySampleCommand({ writeText: async () => {} }, () => { throw new Error("analytics blocked"); }), true);
});

const footerSource = readFileSync(new URL("../components/Footer.astro", import.meta.url), "utf8").match(/<script is:inline>([\s\S]*?)<\/script>/)![1]!;

test("actual newsletter handler counts only an accepted response and keeps success when analytics throws", async () => {
  for (const [httpOk, jsonOk, throwAnalytics] of [[false, true, false], [true, false, false], [true, true, false], [true, true, true]]) {
    const events: unknown[][] = [];
    let listener: (event: { preventDefault: () => void }) => Promise<void> = async () => {};
    const button = { disabled: false, textContent: "Subscribe", getAttribute: () => "Subscribe" };
    const status = { hidden: true, textContent: "", classList: { remove() {}, add() {} }, getAttribute: (name: string) => name === "data-msg-success" ? "Subscribed" : "Failed" };
    class Form {
      hidden = false;
      dataset = { source: "footer", vertical: "global" };
      action = "/api/subscribe";
      parentElement = { querySelector: () => status };
      querySelector() { return button; }
      addEventListener(_name: string, handler: typeof listener) { listener = handler; }
    }
    const form = new Form();
    vm.runInNewContext(footerSource, {
      document: { querySelectorAll: () => [form], documentElement: { lang: "en" } }, HTMLFormElement: Form,
      AbortController, setTimeout, clearTimeout,
      FormData: class { get() { return "private@example.com"; } },
      fetch: async () => ({ ok: httpOk, json: async () => ({ ok: jsonOk }) }),
      window: { ooligoTrack: (...args: unknown[]) => { if (throwAnalytics) throw new Error("blocked"); events.push(args); } },
    });
    await listener({ preventDefault() {} });
    assert.equal(form.hidden, Boolean(httpOk && jsonOk));
    assert.equal(events.length, httpOk && jsonOk && !throwAnalytics ? 1 : 0);
    assert.equal(JSON.stringify(events).includes("private@example.com"), false);
    assert.equal(button.disabled, false);
    if (httpOk && jsonOk) assert.equal(status.textContent, "Subscribed");
  }
});

test("one newsletter request at a time, retaining the address on failure", async () => {
  for (const source of ["footer", "vertical_page"]) {
    const field = { value: "reader@example.test", readOnly: false };
    const button = { disabled: false, textContent: "", getAttribute: () => "Subscribe" };
    const status = { hidden: true, classList: { remove() {}, add() {} }, getAttribute: () => "message" };
    const events: unknown[] = [];
    const requests: { body: string; signal?: AbortSignal }[] = [];
    let submit!: (e: { preventDefault(): void }) => Promise<void>;
    let complete!: (response: Response) => void;
    let expire!: () => void;
    class Form {
      hidden = true;
      action = "/api/subscribe";
      dataset = { source, vertical: source === "footer" ? "global" : "revops" };
      parentElement = { querySelector: () => status };
      querySelector(selector: string) { return selector.includes("email") ? field : button; }
      addEventListener(_name: string, handler: typeof submit) { submit = handler; }
    }
    const form = new Form();
    vm.runInNewContext(footerSource, {
      document: { querySelectorAll: () => [form], documentElement: { lang: "en" } }, HTMLFormElement: Form,
      FormData: class { get() { return field.value; } },
      AbortController,
      setTimeout(fn: () => void) { expire = fn; return 1; },
      clearTimeout() {},
      fetch: async (_url: string, init: typeof requests[number]) => {
        requests.push(init);
        return new Promise<Response>((resolve, reject) => {
          complete = resolve;
          init.signal?.addEventListener("abort", () => reject(new Error("timeout")));
        });
      },
      window: { ooligoTrack: (...args: unknown[]) => events.push(args) },
    });
    const event = { preventDefault() {} };
    assert.equal(form.hidden, false);
    assert.equal(status.hidden, true);
    const stalled = submit(event);
    void submit(event);
    assert.equal(requests.length, 1);
    assert.equal(field.readOnly, true);
    assert.equal(button.disabled, true);
    expire();
    await stalled;
    assert.equal(form.hidden, false);
    assert.equal(status.hidden, false);
    assert.equal(button.disabled, false);
    assert.equal(field.readOnly, false);
    assert.equal(field.value, "reader@example.test");
    assert.equal(events.length, 0);

    const malformed = submit(event);
    complete(Response.json({ ok: "false" }));
    await malformed;
    assert.equal(events.length, 0);
    assert.equal(field.readOnly, false);
    field.value = "corrected@example.test";
    const retry = submit(event);
    assert.equal(JSON.parse(requests[2]!.body).email, field.value);
    complete(Response.json({ ok: true }));
    await retry;
    await submit(event);
    assert.equal(requests.length, 3);
    assert.equal(form.hidden, true);
    assert.equal(events.length, 1);
    assert.equal(JSON.stringify(events).includes("@"), false);
  }
});

test("signup handles provider errors without logging addresses or forwarding page details", async (t) => {
  const request = (body: unknown) => onRequestPost({
    env: { BEEHIIV_PUBLICATION_ID: "pub_test", BEEHIIV_API_KEY: "test" },
    request: new Request("https://ooligo.example/api/subscribe", {
      method: "POST",
      headers: { referer: "https://ooligo.example/r/?private-detail" },
      body: JSON.stringify(body),
    }),
  } as Parameters<typeof onRequestPost>[0]);
  const privateData = "synthetic@example.test";
  const logs = t.mock.method(console, "error", () => {});
  const payloads: { referring_site?: string; email: string; utm_campaign: string }[] = [];
  let status = 502;
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    payloads.push(JSON.parse(String(init.body)));
    if (!status) throw new Error(privateData);
    return new Response(privateData, { status, statusText: privateData });
  });
  const reader = { email: privateData, vertical: "revops", source: "vertical_page" };
  const failed = await request(reader);
  assert.equal(failed.status, 502);
  assert.deepEqual(await failed.json(), { ok: false, error: "server_error" });
  assert.equal(JSON.stringify(logs.mock.calls.map(call => call.arguments)).includes(privateData), false);
  assert.equal(JSON.stringify(payloads[0]).includes("private-detail"), false);
  status = 0;
  assert.equal((await request(reader)).status, 502);
  assert.equal(JSON.stringify(logs.mock.calls.map(call => call.arguments)).includes(privateData), false);
  status = 429;
  assert.equal((await request(reader)).status, 429);
  status = 200;
  assert.deepEqual(await (await request(reader)).json(), { ok: true });
  assert.equal(payloads[3]!.utm_campaign, "revops");
  assert.equal(payloads[3]!.email, privateData);
  assert.equal((await request(null)).status, 400);
  assert.equal(payloads.length, 4);
});

const artifactSource = readFileSync(new URL("../components/ArtifactBrowser.astro", import.meta.url), "utf8").match(/<script is:inline define:vars=\{\{ id, artifactSlug, artifactType, locale \}\}>([\s\S]*?)<\/script>/)![1]!;

test("the files link restores the overview from a file preview without counting a download", () => {
  const overview = new Map([["data-pane", "overview"], ["data-active", "false"]]);
  const preview = new Map([["data-pane-file", "0"], ["data-active", "true"]]);
  const panes = [overview, preview].map(attributes => ({
    getAttribute: (name: string) => attributes.get(name),
    setAttribute: (name: string, value: string) => attributes.set(name, value),
  }));
  const root = { querySelectorAll: (selector: string) => selector === ".ab-pane" ? panes : [] };
  let follow: () => void = () => assert.fail("missing files link handler");
  const link = { addEventListener: (name: string, fn: () => void) => {
    if (name === "click") follow = fn;
  } };
  const events: unknown[][] = [];
  vm.runInNewContext(artifactSource, {
    id: "ab-demo", artifactSlug: "demo",
    document: { querySelector: (selector: string) => selector === 'a[href="#ab-demo-files"]' ? link : root },
    window: { ooligoTrack: (...args: unknown[]) => events.push(args) },
  });
  follow();
  assert.equal(overview.get("aria-hidden"), "false");
  assert.equal(preview.get("aria-hidden"), "true");
  assert.deepEqual(events, []);
});

const sampleText = "  Papier & eau\t🌻\n\nété  \n";
const copyError = "Échec de la copie. Téléchargez le fichier.";

function artifactControls(icon: boolean) {
  const events: unknown[][] = [];
  const navigator: { clipboard?: Pick<Clipboard, "writeText"> } = {};
  const timers = new Set<() => void>();
  const classes = new Set(["sr-only"]);
  const status = {
    textContent: "",
    classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name) },
  };
  const attributes = new Map([["data-ab-copy", "0"], ["aria-describedby", "result"]]);
  if (icon) attributes.set("data-icon", "");
  let click!: (event: { stopPropagation(): void }) => Promise<void>;
  let download!: () => void;
  const button = {
    textContent: icon ? "" : "Copier",
    dataset: { labelDefault: "Copier", labelCopied: "Copié" },
    getAttribute: (name: string) => attributes.get(name) ?? null,
    hasAttribute: (name: string) => attributes.has(name),
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
    addEventListener(_name: string, fn: typeof click) { click = fn; },
  };
  const link = {
    addEventListener(_name: string, fn: () => void) { download = fn; },
    getAttribute: () => "/artifacts/demo.zip",
    hasAttribute: () => false,
  };
  const root = {
    dataset: { copyError },
    querySelectorAll: (selector: string) => selector === ".ab-copy" ? [button] : selector.startsWith("a[download]") ? [link] : [],
    querySelector: (selector: string) => selector === 'pre[data-ab-content="0"]' ? { textContent: sampleText } : null,
  };
  vm.runInNewContext(artifactSource, {
    id: "demo", artifactSlug: "demo", artifactType: "prompt", locale: "fr", navigator,
    document: {
      querySelector: (selector: string) => selector.startsWith(".ab-layout") ? root : null,
      getElementById: (id: string) => id === "result" ? status : null,
    },
    window: { ooligoTrack: (...args: unknown[]) => events.push(args) },
    setTimeout: (fn: () => void) => { timers.add(fn); return fn; },
    clearTimeout: (fn: () => void) => timers.delete(fn),
  });
  return {
    navigator, events, download, status, copy: () => click({ stopPropagation() {} }),
    expire: () => timers.forEach(fn => fn()),
    visible: () => !classes.has("sr-only"),
    success: () => icon ? attributes.has("data-copied") : button.textContent === "Copié",
  };
}

for (const icon of [true, false]) {
  const control = icon ? "card" : "pane";
  test(`artifact ${control} offers a fallback on failure and distinguishes download clicks from successful writes`, async () => {
    const ui = artifactControls(icon);
    ui.download();
    await ui.copy();
    assert.equal(ui.status.textContent, copyError);
    assert.equal(ui.visible(), true);
    const writes: string[] = [];
    ui.navigator.clipboard = { async writeText(text) { writes.push(text); } };
    await ui.copy();
    assert.equal(ui.success(), true);
    assert.equal(ui.status.textContent, "Copié");
    ui.navigator.clipboard.writeText = async () => { throw new Error("denied"); };
    await ui.copy();
    assert.equal(ui.success(), false);
    ui.expire();
    assert.equal(ui.status.textContent, copyError);
    assert.deepEqual(writes, [sampleText]);
    const details = { workflow_slug: "demo", artifact_type: "prompt", locale: "fr" };
    assert.deepEqual(structuredClone(ui.events), [
      ["artifact_download_click", { ...details, download_kind: "bundle" }],
      ["artifact_copy", details],
    ]);
  });

  test(`artifact ${control} ignores late feedback from an earlier copy`, async () => {
    const ui = artifactControls(icon);
    let finish!: () => void;
    ui.navigator.clipboard = { writeText: () => new Promise<void>(resolve => { finish = resolve; }) };
    const first = ui.copy();
    assert.equal(ui.events.length, 0);
    ui.navigator.clipboard.writeText = async () => { throw new Error("denied"); };
    await ui.copy();
    finish();
    await first;
    assert.equal(ui.success(), false);
    assert.equal(ui.status.textContent, copyError);
    assert.equal(ui.events.length, 1);

    let deny!: () => void;
    ui.navigator.clipboard.writeText = () => new Promise<void>((_, reject) => { deny = reject; });
    const second = ui.copy();
    assert.equal(ui.status.textContent, "");
    ui.navigator.clipboard.writeText = async () => {};
    await ui.copy();
    deny();
    await second;
    assert.equal(ui.events.length, 2);
    assert.equal(ui.success(), true);
    assert.equal(ui.status.textContent, "Copié");
    ui.expire();
    assert.equal(ui.success(), false);
    assert.equal(ui.status.textContent, "");
  });
}

test("placement examples use real tool pages, keep their locale and never open an enquiry", () => {
  const localised = new Set<string>();
  for (const { code } of locales) {
    const page = advertiseByLocale[code];
    assert.ok(page);
    const label = page.viewOnTool;
    assert.ok(label && label.trim().length > 5);
    localised.add(label);
    assert.match(page.placements["tool-sidebar"].where, /1[.,  ]?024/);
    const copy = JSON.stringify(page);
    assert.doesNotMatch(copy, /published rubric|rúbrica publicada|rubrica publicada|公開されたルーブリック|grille publiée|veröffentlichten Bewertungsraster/i);
    const tools = ["clay", "attio"];
    const targets = { "tool-sidebar": tools, "vertical-banner": ["revops"] };
    for (const [hash, name] of [
      ["#tool-sidebar/clay", "clay"], ["#vertical-banner/revops", "attio"],
      ["#tool-sidebar/unpublished", "attio"], ["#tool-sidebar/https://example.com", "attio"], ["", "attio"],
    ]) {
      const choice = adEnquiryFromHash(hash, targets);
      assert.equal(toolExample(tools, choice), name);
      assert.ok(readFileSync(new URL(`../../../../content/tools/${code}/${name}.mdx`, import.meta.url), "utf8"));
    }
  }
  assert.equal(localised.size, locales.length);
  assert.equal(toolExample([]), undefined);
  assert.equal(toolExample(["clay"], { placement: "tool-sidebar", target: "attio" }), "clay");
});
