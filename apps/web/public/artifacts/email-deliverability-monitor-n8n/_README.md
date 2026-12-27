# Email deliverability monitor for n8n

Start with **Offline preview**. This inactive template uses synthetic daily spam rates to test your review process. No account, payment or live sending domain is needed. It has been checked with local fixtures only. A live n8n import, Google access and the optional provider integrations have not been verified.

## Import and check the preview

1. Unzip the download. Import `email-deliverability-monitor-n8n.json` into a **new**, inactive workflow. Keep the existing workflow intact until you have compared its results with the replacement. Leave the schedule, webhook and IMAP triggers disabled.
2. Run **Offline preview** manually. Open **Threshold Check (Code)** and inspect the three rows below. The dates roll with the UTC clock. No external nodes should execute.
3. **Dedup Gate (Static Data)** should output zero items. This is the intended stopping point. Review the rows in the execution before closing it. The export does not save execution history by default.

| Synthetic domain | Inputs | Expected outcome |
| --- | --- | --- |
| `review.example` | Yesterday 0.004 and the previous day 0.001 | `critical` at 0.4%, with two distinct recent days |
| `quiet.example` | Yesterday 0 | `ok` for that day only |
| `missing.example` | No observations | `ops` with `yesterday-unavailable` |

Preview rows are marked `preview: true`. They cannot reach remediation even after an outbound opt-in. The preview checks the normalizer and thresholds. It does not validate network requests or credentials.

## Move a previous installation to Postmaster Tools v2

The [Gmail release notes](https://developers.google.com/workspace/gmail/release-notes) recorded the v1 and v1beta1 deprecation and shutdown process on 10 November 2026. A [migration](https://developers.google.com/workspace/gmail/postmaster/guides/migration-v2) changes the HTTP method, request body and result fields. Do not copy the old request or its parser into this version. Google [excludes the former IP and domain reputation metrics](https://support.google.com/mail/answer/16594218?hl=en) from v2.

### First read, with notifications off

1. Use a domain you are authorized to monitor in Postmaster Tools. In **Domain Register (Static)** replace the entire example array with one record. Use its bare domain, lower case or ASCII IDNA form, and the appropriate severity. Remove example domains. No URL, mailbox or DNS changes are required.
2. Configure **HTTP — Postmaster Tools** with n8n's [generic OAuth2 credential](https://docs.n8n.io/integrations/builtin/credentials/httprequest/) for the Google authorization code flow. Choose the [read-only traffic scope](https://developers.google.com/workspace/gmail/postmaster/reference/rest/v2/domains.domainStats/query), `https://www.googleapis.com/auth/postmaster.traffic.readonly`. Keep credentials in n8n. The file contains placeholders only.
3. In **Prepare Gmail query**, set `readGmail` to `true` for this private copy. Keep `rateUnit` at `'unverified'`. Keep the workflow unpublished, `enableOtherChecks` and `enableOutbound` false. To test the read path manually, temporarily move the **Offline preview** trigger's connection from **Sample Gmail days** to **Domain Register (Static)**. Do this only when ready for a real Google request. Restore the original connection after checking.
4. For a successful response with yesterday present, **Gmail daily observations** returns `ops` with `verify-units` and `rawByDate`. Compare a nonzero observation with the same domain and UTC day in [Postmaster Tools](https://postmaster.google.com/). For a display of 0.2%, `0.002` means `'fraction'` and `0.2` means `'percent'`. Confirm with another day. Zero cannot distinguish units. If unsure, stay unverified. Only select the matching `rateUnit` after verification.
5. Compare the next result with the dashboard again. The normalized `value` is a fraction. Multiply by 100 for display. Check each additional domain separately before relying on a schedule. Disable the old schedule before enabling a new one to avoid duplicate work.

### Contract and limits

**Prepare Gmail query** requests one [SPAM_RATE metric](https://developers.google.com/workspace/gmail/postmaster/reference/rest/v2/MetricDefinition) called `gmailSpam`. It posts to `domains.domainStats.query` using [the seven completed UTC dates](https://developers.google.com/workspace/gmail/postmaster/reference/rest/v2/TimeQuery) with both endpoints included. A request asks for ten rows per page. The HTTP node follows the next page token, up to eight requests per domain. It spaces requests between domains and between pages by 1 second and uses a 10-second request timeout.

The normalizer uses n8n item links to retain the requesting domain. It reads [daily values](https://developers.google.com/workspace/gmail/postmaster/reference/rest/v2/QueryDomainStatsResponse) from `domainStats`, accepts numeric `doubleValue` or `floatValue` only and collapses identical dates. A response error, leftover token, conflicting duplicates, invalid date, unrelated metric or result for a different domain requires review. If the HTTP node itself stops, treat the execution as failed. Neither an empty execution nor `ops` establishes a healthy rate.

- The [dashboard](https://support.google.com/mail/answer/14668346?hl=en) can lag more than a day and omit low-volume observations. `missingDays` records unavailable dates. If yesterday is missing, wait for the next update. Never substitute zero or a previous day.
- The example flags `alert` from 0.1% and `critical` from 0.3% with at least two observed dates among the latest three completed UTC days. If yesterday is the only reported date in that window, even a high rate stays at alert level. These are local review rules. They do not predict provider enforcement. `rollingMean` uses only earlier available dates and can be null.
- When environment access is allowed, `SPAM_RATE_ALERT_THRESHOLD` and `SPAM_RATE_CRITICAL_THRESHOLD` use fractions. `POSTMASTER_MIN_POINTS_FOR_CRITICAL` accepts 2 or 3. Preview always uses the defaults. When access is blocked, review the defaults in **Threshold Check (Code)** instead of weakening the runner's settings.
- Measure coverage by distinct reported dates per domain out of seven. Track unknown days, confirmed alerts, time to review and actual request volume separately. With an hourly schedule there are up to 24 scheduled queries per domain per day before pagination. Hourly polls do not generate hourly Gmail observations.

## Optional integrations and side effects

Leave these off for a Gmail-only review. These are separate, unverified templates. They require their own provider accounts, contracts and tests. The Smartlead, Instantly, Claude and Slack HTTP nodes are also individually disabled. Changing a switch alone does not enable them. Review each node and its credentials before enabling it in a separate test copy.

1. **Smartlead, Instantly and DNSBL** sit behind `enableOtherChecks`. The branch fans out to both vendors for every registered domain. Restrict routing and check each response schema, permissions, quotas and costs before use. DNS lookups disclose queries to resolvers. The DNS and DMARC Code nodes need supported built-in modules on a suitable runner.
2. **IMAP** is an independent trigger, disabled on import. It can read and change mailbox state. Verify permissions, parsing and error handling on synthetic mail first. The disabled **webhook** would initiate a full register sweep. Do not expose it without access controls.
3. **Claude and Slack** are off behind `enableOutbound = false` in **Dedup Gate (Static Data)**. Keep them off for manual review. A live opt-in can share domain and metric information with external providers, incur charges and send real messages. Review the payload, credentials, destination, costs and retention policy separately before considering this option. Manual executions and non-alert statuses cannot send. The gate uses fixed 12-hour UTC buckets per domain, metric and status. Persistence depends on successful production runs.
4. The safest follow-up is manual. Check the dated rate and missing days, compare the affected sender’s complaint and authentication data, then record the decision and review date. The template does not change DNS, pause campaigns or guarantee inbox placement.
