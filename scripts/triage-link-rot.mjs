#!/usr/bin/env node
// Offline support for reviewing a link-rot report. Never request the URLs.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { extractLinks, linkSource, readDocuments } from "./check-content-links.mjs";

const failure = (status) => status === "DEAD" || status === "FLAKY";

function dateOf(day) {
  const date = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) {
    throw new Error(`Invalid check date: ${day}. Expected a calendar date in YYYY-MM-DD format.`);
  }
  return date;
}

function readLog(log) {
  const rows = [];
  for (const [i, line] of log.split(/\r?\n/).entries()) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const match = /^(\S+)\s+(DEAD|FLAKY|AUTH|redirect-domain-change)\s+(https?:\/\/\S+)(?:\s+->\s+(\S+))?$/.exec(line.trim());
    if (!match || (match[2] !== "redirect-domain-change" && match[4])) {
      throw new Error(`Malformed link-rot log entry at line ${i + 1}`);
    }
    const [, day, status, url] = match;
    dateOf(day);
    rows.push({ day, status, url });
  }
  return rows.sort((a, b) => a.day.localeCompare(b.day));
}

// The log omits successes and can contain partial sweeps. Only positive
// evidence on three consecutive scheduled Sundays supports a weekly streak.
export function weeklyEvidence(log, { asOf, urls = [] } = {}) {
  const rows = readLog(log);
  const anchor = asOf ?? rows.at(-1)?.day;
  if (anchor === undefined) throw new Error("No dated entries in the failure log. Specify --as-of YYYY-MM-DD to inspect a Sunday.");
  const end = dateOf(anchor);
  if (end.getUTCDay() !== 0) throw new Error("Specify a scheduled Sunday with --as-of YYYY-MM-DD");
  const dates = [14, 7, 0].map((days) => new Date(end.getTime() - days * 86400000).toISOString().slice(0, 10));
  const history = rows.filter(({ day }) => day <= dates[2]);
  const targets = new Set(urls.length ? urls : history.filter(({ status }) => failure(status)).map(({ url }) => url));
  const reports = [...targets].sort().map((url) => {
    const seen = history.filter((row) => row.url === url);
    const window = seen.filter(({ day }) => day >= dates[0]);
    const status = dates.map((date) => [...new Set(window.filter(({ day }) => day === date).map((row) => row.status))]);
    const extra = window.filter(({ day }) => !dates.includes(day));
    return {
      url, lastLogged: seen.at(-1)?.day ?? null, status, extra,
      threeWeeklyFailures: !extra.length && status.every((s) => s.length === 1 && failure(s[0])) ? "confirmed" : "unconfirmed",
    };
  });
  return {
    dates,
    coverage: "Failure log only. A partial sweep or missing record cannot establish success.",
    reports,
  };
}

const urlFields = ["website", "pricing_url", "affiliate_link", "download_url"];

// An anchor on the same document is still the target of an HTTP check.
// Keep path, query and scheme distinctions, including /contact vs /contact-us.
function destination(href) {
  if (typeof href !== "string" || !/^https?:\/\//i.test(href)) return undefined;
  try {
    const url = new URL(href);
    url.hash = "";
    return url.href;
  } catch {
    return href;
  }
}

export function triage(log, documents, options) {
  const result = weeklyEvidence(log, options);
  const { reports } = result;
  const sources = new Map(reports.map(({ url }) => {
    const key = destination(url);
    if (!key) throw new Error("Specify an HTTP(S) URL from the log");
    return [key, []];
  }));
  const usesOf = (href) => sources.get(destination(href));
  for (const { file, data, body, lineOffset = 0 } of documents ?? readDocuments()) {
    for (const field of urlFields) usesOf(data[field])?.push({ file, kind: field });
    if (!/https?:\/\//i.test(body)) continue;
    for (const { href, line } of extractLinks(body)) {
      usesOf(href)?.push({ file, line: lineOffset + line, kind: "href" });
    }
    // A literal in prose, a comment or unusual markup needs a human look.
    // In particular, keep the prefix before a <placeholder> in code visible
    // when the original URL sweep stopped at the opening angle bracket.
    const visible = linkSource(body, { keepComments: true });
    for (const match of body.matchAll(/https?:\/\/[^\s`"'<>]+/gi)) {
      const uses = usesOf(match[0]) ?? usesOf(match[0].replace(/[.,;!?)\]}]+$/, ""));
      if (!uses) continue;
      const line = lineOffset + body.slice(0, match.index).split("\n").length;
      const kind = visible[match.index] === " " ? "code" : "mention";
      if (kind === "mention" && uses.some((use) => use.file === file && use.line === line && use.kind === "href")) continue;
      uses.push({ file, line, kind });
    }
  }
  for (const report of reports) {
    report.sources = usesOf(report.url);
    const kinds = new Set(report.sources.map(({ kind }) => kind));
    if (kinds.has("href") || urlFields.some((field) => kinds.has(field))) report.source = "link-or-field";
    else if (kinds.has("mention")) report.source = "review-mention";
    else report.source = kinds.has("code") ? "code-only" : "not-found";
  }
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ options: { "as-of": { type: "string" } }, allowPositionals: true });
    const log = readFileSync(new URL("../content-strategy/link-rot.log", import.meta.url), "utf8");
    const report = triage(log, undefined, { urls: positionals, asOf: values["as-of"] });
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(`[link-rot] ${error.message}`);
    process.exitCode = 1;
  }
}
