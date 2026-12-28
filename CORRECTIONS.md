# Corrections log

This is the only mechanism by which the ooligo content quality bar improves. Every reader-reported error gets logged here, triaged, fixed, and — if a class of error recurs — fed back into `CONTENT_PIPELINE.md` and `CONTENT_VOICE.md` as a bar update.

Without this loop, the bar stays static while reality drifts. With it, every reported error is one of: a fix, or a learned rule.

## How to report a correction

- **GitHub Issue**: open an issue at <https://github.com/marius-bughiu/ooligo/issues> with the `correction` label. Include the page URL, the specific claim or section that's wrong, and (if you have it) the source for the correct version.
- **Email**: marius.bughiu@gmail.com with subject `[ooligo correction]` and the same details.

If you spot a bias issue (e.g. a recommendation that seems skewed by an undisclosed affiliation), say so explicitly. Bias reports are routed differently (see "Bias triage" below).

## Triage rules

- **All reports get a response within 7 days**. Either a fix lands and the reporter is notified, or the report is closed-with-reason and the reporter is told why.
- **Factual errors get a same-day fix** when the source is in hand. Pricing, dates, named integrations, regulatory citations.
- **Stale-data reports** trigger a refresh against current sources, not a one-line patch. Re-author the affected sections; bump `last_updated`.
- **Voice / bias reports** route to a quarterly review, not an immediate fix, unless the language is actionable-libel-adjacent (defamation risk). Then immediate.
- **Missing-context reports** ("you didn't mention that X breaks Y") trigger an inline addition + entry in this log so the same gap is checked across sibling pages.

## Quarterly bar review

Every quarter, a single session walks this entire log and asks one question per error class: *did this surface a gap in the bar that needs codifying?*

If a class recurs **3+ times in a quarter**, the bar is missing something. Update `CONTENT_PIPELINE.md` (for substance gaps) or `CONTENT_VOICE.md` (for voice gaps), and link the doc-update commit back to the corrections that triggered it.

The quarterly review also looks at:

- Are we fixing the same page repeatedly? Maybe the page needs a full re-author, not patches.
- Are corrections clustered in one vertical? Maybe that vertical needs deeper editorial review.
- Are corrections clustered against entries from a specific authoring session? Maybe that session's prompt needs revision.

## Log format

Each entry uses this template (most recent at top):

```markdown
### YYYY-MM-DD — [page slug] — [error class]

**Source**: GitHub issue #N | email | Slack | internal review
**Page**: `<full path or URL>`
**Reported by**: name (or "anonymous reporter")
**Class**: factual | stale | voice | missing-context | bias | broken-link | translation
**Severity**: high (page is misleading on a load-bearing claim) | medium (page is partially wrong) | low (typo, minor)

**What was wrong**:
A specific quote of the original content + what the reporter said is wrong.

**Resolution**:
- Fixed in commit `<sha>`: brief description of the fix
- OR closed-with-reason: explanation of why no fix is warranted

**Bar implication** (filled in at quarterly review):
- Class so far this quarter: 1 of N (or "first instance")
- Bar update: none yet (awaiting recurrence) | linked to CONTENT_PIPELINE.md commit `<sha>` | linked to CONTENT_VOICE.md commit `<sha>`
```

## Bias triage

A bias report ("you recommend X but the affiliate-link is set" or "you dismiss Y but Y has 40% market share") gets specific handling:

1. **Same-week response** with the editorial reasoning behind the recommendation, citing the source bucket per `CONTENT_PIPELINE.md`.
2. If the reporter is right and the recommendation is genuinely affiliation-influenced, the affiliate link is removed and the recommendation is re-evaluated against the bar.
3. The bias report is logged here regardless of outcome — even when the recommendation stands. Pattern detection across multiple bias reports is what catches systemic skew.

## Closed-with-reason templates

Not every report results in a fix. Common close-reasons:

- **Out of scope**: "The reporter wants us to add a tool we've explicitly chosen not to cover (e.g. consumer apps for personal use). Catalog scope is in `ARCHITECTURE.md`."
- **Disagree on the recommendation**: "The page recommends X over Y. Reporter prefers Y. We've reviewed the bar evidence and stand by X. Reporter's preference noted; will revisit at quarterly review if pattern emerges."
- **Source unavailable**: "Reporter says claim is wrong but didn't provide a counter-source. Searched current vendor docs / public reports / etc. and could not find a more current number. Original claim stands; flagged for re-check at next refresh SLA."
- **Already addressed**: "Issue was already fixed in commit X (date)." Link the commit.

---

## Log

*New entries below this line. Most recent at the top.*

### 2026-12-28 — Arrows CRM support and sales agents

A reader flagged our advice to rule out Arrows unless you use HubSpot or Salesforce. The [CRM directory](https://arrows.to/integrations/?category=crm) also lists Pipedrive, Attio and Close. Arrows documents [Zoho CRM](https://arrows.to/resources/new-connectors-page/) separately. All six versions of the [Arrows profile](https://ooligo.com/en/tools/arrows/) now cover the sales agents and [current pricing](https://arrows.to/pricing/). The [FAQ](https://arrows.to/faq/) confirms that Arrows still supports existing onboarding customers but has stopped selling that product. We removed its score and free trial from the profile.

### 2026-12-28 — Microsoft 365 Copilot Business and related plans

[#166](https://github.com/marius-bughiu/ooligo/issues/166) covered Teams, Word, Copilot Studio, Microsoft 365 Copilot and Copilot for Legal in all six languages. [Microsoft’s US page](https://www.microsoft.com/en-us/copilot/pricing/business) showed $18 per user per month for the first year of an annual subscription purchased July 1–December 31, 2026. We removed that offer from the profiles and used the $21 list price with annual payment. The [Business limit](https://www.microsoft.com/en-us/licensing/product-licensing/microsoft-365) includes user 300.

We also corrected the [Teams Enterprise](https://www.microsoft.com/en-us/microsoft-teams/compare-microsoft-teams-enterprise-options) example, separated [January credit pack pricing](https://learn.microsoft.com/en-us/partner-center/announcements/2026-december#upcoming-changes-to-microsoft-ai-purchasing-options) from existing commitments and removed the standalone price for [Legal plugins](https://support.microsoft.com/en-us/word/get-started-with-copilot-for-legal).

### 2026-12-27 — Superblocks hosted apps and Enterprise commitments

Issues [#64](https://github.com/marius-bughiu/ooligo/issues/64) and [#65](https://github.com/marius-bughiu/ooligo/issues/65) flagged intermittent access to the pricing page and homepage. We kept both vendor links. The six profiles now show how [Teams pricing](https://www.superblocks.com/pricing) adds hosting charges for extra apps. The [Enterprise billing guide](https://docs.superblocks.com/admin/billing-overview) explains how Clark usage and published apps draw on the same dollar commitment. We removed the estimated dashboard quota, unsupported top-up rates and suggested contract prices.

### 2026-12-27 — TestGorilla assessment pricing

The old TestGorilla entry priced jobs, and the Vervoe comparison used older plan rates. We updated both pages in all six languages. [TestGorilla](https://www.testgorilla.com/pricing/) prices assessment plans per account and sourcing separately per seat. We show the annual starting prices and [credit charges](https://support.testgorilla.com/hc/en-us/articles/42729664355739-Everything-you-need-to-know-about-credits) for two screening scenarios. We also removed the old estimates from the comparison because [Vervoe requests a quote](https://vervoe.com/pricing/).

### 2026-12-27 — TestGorilla references in eight recruiting profiles

The Codility, SHL, Glider AI, iMocha and Maki People profiles cited outdated TestGorilla assessment prices. The Wonderlic, Criteria and Hogan profiles assumed a fixed Core allowance or cost per person. We corrected these references in all six languages using [TestGorilla’s published plans](https://www.testgorilla.com/pricing/) and [credit rules](https://support.testgorilla.com/hc/en-us/articles/42729664355739-Everything-you-need-to-know-about-credits). The examples now account for assessment starts and extra services such as video questions. The eight vendors’ own pricing verification dates are unchanged.

### 2026-12-27 — HackerRank attempts and comparison prices

The [homepage](https://www.hackerrank.com/) flagged in [#38](https://github.com/marius-bughiu/ooligo/issues/38) returned 500 to HEAD and 200 to GET. We kept the working link. [HackerRank’s online terms](https://www.hackerrank.com/about-us/pricing-terms) count a test start or interview join, so we removed the claim that unfinished tests are free from the profiles and comparisons in all six languages. We compared [HackerRank](https://www.hackerrank.com/work/pricing), [CodeSignal](https://codesignal.com/pricing/) and [TestGorilla](https://www.testgorilla.com/pricing/) by billable session and updated [Chakra invitation permissions](https://www.hackerrank.com/work/mcp/docs/).

### 2026-12-27 — Talview pilot fees and candidate minimums

The six profiles now link directly to [Talview’s English site](https://www.talview.com/en/) after the root URL failures in [#67](https://github.com/marius-bughiu/ooligo/issues/67). [Talview’s pricing FAQ](https://www.talview.com/en/pricing) describes a typical minimum of about 150 to 200 candidates and possible pilot charges above 10 candidates. We removed unsupported implementation estimates and discount claims. The new example compares quotes for 200 candidates with and without supervision of 40 technical interviews.

### 2026-12-27 — Luminance NDA review and negotiation

[Issue #41](https://github.com/marius-bughiu/ooligo/issues/41) flagged a dead press link in the contract review SOP. The [March announcement](https://www.luminance.com/press-releases/luminance-enhances-the-legal-industrys-only-100-ai-autonomous-contract-negotiation-tool-to-show-the-why-behind-every-decision-and-opens-it-to-the-entire-enterprise) put NDAs above 15% of enterprise contracts in Luminance’s own data and described a beta with selected customers. The [October update](https://www.luminance.com/resources/forward-october-2026) invited teams to join the NDA Negotiation Agent waitlist. The SOP, two related guides, the Luminance profile and the Kira comparison now distinguish preparing a draft from sending it automatically, in all six languages.

### 2026-12-27 — OnRamp pricing and assistant permissions

The address in [#40](https://github.com/marius-bughiu/ooligo/issues/40) redirects to [OnRamp’s current pricing](https://onramp.ai/pricing). The $15,000 starting price has no stated billing period. We removed the annual estimates from OnRamp and the fixed annual price from GUIDEcx’s comparison in all six languages. The profiles now compare two quotes for the same 80 projects and explain [MCP activation and permissions](https://help.onramp.ai/articles/connect-an-ai-assistant-to-onramp-mcp).

### 2026-12-27 — Ringover call charges

The links flagged by [#47](https://github.com/marius-bughiu/ooligo/issues/47) and [#48](https://github.com/marius-bughiu/ooligo/issues/48) work in a browser. We checked [US plan prices](https://www.ringover.com/pricing), [add-ons](https://www.ringover.com/add-ons-prices) and [AIRO billing](https://support.ringover.com/en-gb/knowledge-base/41860922431121-how-to-create-your-voice-agent). The six profiles now count conversations by duration, include outbound charges from the first ring and show how to budget for 20 people. We left CRM Autofill out of the subtotal because the plan cards and comparison table disagree.

### 2026-12-27 — Clari forecast and pipeline exports

[Issue #34](https://github.com/marius-bughiu/ooligo/issues/34) flagged the sample gateway. The [Clari API reference](https://developer.clari.com/documentation/external_spec) sets the gateway default to `v4` while the document version is `5.0.0`. The six guides and sample now use that default. The sample reads [forecast entries](https://help.salesloft.com/s/article/How-to-Read-Claris-Export-API-Output) and audit `items`, flags partial results and stops at one audit page. Verification used simulated responses only.

### 2026-12-27 — Holly sourcing credits and hireEZ access

[Link review #12](https://github.com/marius-bughiu/ooligo/issues/12) found a product link that led to a company announcement. We now link directly to the [recruitment service](https://www.hiringagents.ai/company). The six profiles and comparisons explain [HiringAgents’ credit and refund terms](https://www.hiringagents.ai/pricing) and compare three billable introductions with [hireEZ’s monthly starting price](https://hireez.com/pricing/). Eligibility for Growth affects which costs less.

### 2026-12-27 — When to use the LeanData routing reader

[Internal review #125](https://github.com/marius-bughiu/ooligo/issues/125) found that our workflow overlooked routing questions available to eligible admins in the [LeanData MCP beta](https://support.leandata.com/s/article/LeanData-MCP). The [revised guides and bundled README](https://github.com/marius-bughiu/ooligo/commit/f826245daf6cc47096d587f8e5fb737ca0eb66e9) explain how [cloud history](https://support.leandata.com/s/article/Audit-Logs) differs from the Salesforce rows the reader can see. We updated the [Salesforce setup guidance](https://developer.salesforce.com/docs/platform/api-rest/guide/intro-oauth-and-connected-apps.html) and checked the request counts and row limits with synthetic data.

### 2026-12-27 — Goody subscriptions and gift charges

[Internal review #131](https://github.com/marius-bughiu/ooligo/issues/131) found that our six profiles described the gifts themselves as free. Starter has no subscription fee. Goody’s [fee guide](https://www.ongoody.com/blog/goody-pricing-explained) lists a 5% processing fee on the gift price before shipping and tax. We clarified payment timing and [Pro billing options](https://support.ongoody.com/en_us/choose-a-plan-rJIo8pRhl) and removed the annual plan’s monthly equivalent from cards and structured offers.

### 2026-12-27 — Interview scheduling with incomplete calendars

[Issue #139](https://github.com/marius-bughiu/ooligo/issues/139) reproduced suggestions when one calendar was missing or unreadable. The inactive n8n example now requires a confirmed window for the current stage and interview, plus complete coverage from [Calendar](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query). The six guides describe the offline checks and why [Greenhouse events](https://docs.greenhouse.io/webhooks.html#candidate-stage-change) need verified email mapping and duplicate handling before any live use.

### 2026-12-27 — Lavender Email Coach retirement

[Internal review #121](https://github.com/marius-bughiu/ooligo/issues/121) found that we still recommended a free Coach pilot. [Lavender](https://lavender.ai/) gives December 31, 2026 as the end date. Its pricing table still loads. The transition link leads to [ZoomInfo’s acquisition announcement](https://www.zoominfo.com/newsroom/press-releases/zoominfo-acquires-lavender), which gives no account transfer instructions. [Ora](https://lavender.ai/ora) is a separate sales agent.

The [correction](https://github.com/marius-bughiu/ooligo/commit/678b90457b720e943cedfb5783168f9aee5dd2aa) preserves the profile and comparison in all six languages. We removed the rollout recommendation and checked the linked offers. [Regie.ai](https://regie.ai/pricing) lists RegieGO plans, and [Amplemarket](https://www.amplemarket.com/pricing) quotes Startup at $600 per month on an annual term including 2 users. The $300 figure was an allocation per user. We verified the cards, pricing links and structured data against the revised articles.

### 2026-12-27 — Traction Complete module pricing

[Internal review #126](https://github.com/marius-bughiu/ooligo/issues/126) found that the catalog and its structured offer applied a $15 monthly price for [Complete Hierarchies](https://appexchange.salesforce.com/appxListingDetail?listingId=a0N3000000B5SpKEAV&tab=p) to the entire suite. [Complete Leads](https://appexchange.salesforce.com/appxListingDetail?listingId=a0N30000000q4u7EAA&tab=p) has a separate listing for routing. [Traction Complete quotes by configuration](https://tractioncomplete.com/articles/traction-complete-vs-leandata/). We removed the suite amount, unsupported contract estimates and discount assumptions across all six languages, including the annual figure in the Kernel AI recommendations. We could not verify a minimum commitment for a specific configuration. The profiles explain what to check in a written quote.

### 2026-12-27 — Which Workable modules the quoted price includes

In [the hiring guide](https://ooligo.com/en/stacks/high-volume-recruiting-stack/), we attributed the Recruiting price to the Recruiting and HR bundle. [Workable’s calculator](https://www.workable.com/pricing) promotes the bundle while the HR switch is off. With annual billing and 1–20 employees selected, Standard costs $3,588 a year for Recruiting alone and $4,308 with HR. We checked both switch positions and the next three employee bands.

[Internal review #109](https://github.com/marius-bughiu/ooligo/issues/109) also found an outdated $169 starting price. [The profile correction](https://github.com/marius-bughiu/ooligo/pull/113) covers the plans and billing options. The [Gusto comparison](https://ooligo.com/en/tools/gusto/) now explains how to price Recruiting separately when a team already has HR software. The changes cover all six languages. For future price checks, record the selected modules, employee band and billing period together.

### 2026-12-27 — LeanData quotes and access to the MCP beta

[Internal review #122](https://github.com/marius-bughiu/ooligo/issues/122) found an unsupported lead-volume pricing rule and annual contract estimates. [LeanData’s pricing FAQ](https://www.leandata.com/platform/pricing/) lists features, Salesforce objects and users or queues. Setup and onboarding cost extra. We updated the profile, Chili Piper comparison, governance guide and Traction Complete recommendation in six languages. We also clarified which plans and roles qualify for the [LeanData MCP beta](https://support.leandata.com/s/article/LeanData-MCP).

### 2026-12-27 — Mutiny credit pricing

[Internal review #101](https://github.com/marius-bughiu/ooligo/issues/101) found estimates tied to team size and a stale Enterprise minimum. [Mutiny’s plans](https://www.mutinyhq.com/pricing) now agree with its [FAQ](https://www.mutinyhq.com/faqs/how-much-does-mutiny-cost). Paid plans charge for credit use and include unlimited members. The [six revised profiles](https://github.com/marius-bughiu/ooligo/commit/a812872ba827b21ed17e7d649554747c1c3d72e4) show representative tasks and how to measure the cost of revisions.

### 2026-12-27 — Standalone products, usage charges and pricing comparisons

[Sense #102](https://github.com/marius-bughiu/ooligo/issues/102) corrected a $500 offer that represented a standalone tool and a $2,000 starting price attributed to Enterprise Staffing. [Sense’s price list](https://www.sensehq.com/sense-pricing) distinguishes Staffing Teams from its quoted enterprise package. We also updated the Paradox comparison and related ConverzAI references.

[Reveal #103](https://github.com/marius-bughiu/ooligo/issues/103) removed unsupported contract estimates and rollout schedules. The six [profiles](https://ooligo.com/en/tools/reveal/) now distinguish a negotiated platform quote from [aji review units](https://docs.revealdata.com/docs/aji-billing). Related Relativity, Syllo and Consilio comparisons follow the same distinction.

The [correction](https://github.com/marius-bughiu/ooligo/commit/70cdc86be4de74941029bd9b3c64be873b1b4106) covers the six languages. We verified the table headers no longer hide the prices and both values fit side by side on phones.

### 2026-12-27 — Pinpoint pricing and recruiting comparisons

[Internal review #100](https://github.com/marius-bughiu/ooligo/issues/100) found a $600 monthly starting price in the [Pinpoint profile](https://ooligo.com/en/tools/pinpoint/) and its structured offer. [Pinpoint requests a quote](https://www.pinpointhq.com/request-pricing). The six editions now explain how to compare brand coverage, implementation and renewal terms. We also corrected related Kula and Zoho Recruit comparisons and checked [Pinpoint’s MCP support](https://www.pinpointhq.com/features/mcp). The [correction](https://github.com/marius-bughiu/ooligo/commit/7a56cc8590979e7882a7025377ae72f2f3b5e5bf) preserves the editorial scores.

The [pricing checklist](./CONTENT_PIPELINE.md#tools) now asks authors to verify the billing unit, distinguish standalone products from platform prices and check structured offers alongside the article. When a supplier quotes individually, explain which terms the buyer should request.

### 2026-11-02 — Privilege logs, legal intake and MSA negotiation

The privilege-log guide previously presented example columns, treatment of email threads and review percentages as general requirements. The six editions now distinguish the U.S. federal disclosure rule from choices governed by the matter’s orders and protocol. The editable workbook contains two fictional entries, including a possible work-product claim held for factual review. [Privilege log guide](https://ooligo.com/en/learn/privilege-log-format/) · [Current federal rules](https://www.uscourts.gov/forms-rules/current-rules-practice-procedure/federal-rules-civil-procedure)

The intake guide and negotiation workflow quoted completion times, savings and costs without measured results. All six editions now follow one fictional SaaS agreement from a missing intake date to two rounds of clause review. The downloadable form names the next owner. The eight-prompt pack includes the source clauses, buyer playbook and a worked response for each prompt. The proposed 45-day exception remains with counsel. [Legal intake guide](https://ooligo.com/en/learn/legal-intake/) · [MSA negotiation pack](https://ooligo.com/en/workflows/msa-negotiation-prompt-pack/)

### 2026-11-02 — Sales-cycle percentiles and SaaS customer economics

The sales-cycle guide called P90 a worst-case estimate. In the revised nine-opportunity example, the five wins have a 30-day median, a 76-day inclusive P90 and a 100-day maximum. Loss durations and the age of open deals are reported separately. [Sales cycle length](https://ooligo.com/en/learn/sales-cycle-length/)

The LTV:CAC and unit economics guides used universal spending thresholds and blurred revenue from new and existing customers. The new example attributes acquisition spending to ten new subscribers. It yields a 20-month simple payback, while a separate calculation for existing customers yields 102.5% net revenue retention. All six language editions link to the same editable workbook and explain the fictional inputs and assumptions. [LTV:CAC](https://ooligo.com/en/learn/ltv-cac/) · [Unit economics](https://ooligo.com/en/learn/unit-economics/) · [Example workbook](https://ooligo.com/downloads/revops-cohort-workbook.xlsx)

### 2026-11-02 — Attio stack budgets and Claude versus Cursor

The Attio CRM stack budget assumed ten Fathom Team seats while leaving readers to infer which CRM could receive all ten users’ summaries. All six editions now separate a manual Attio note from a supported ten-user HubSpot connection. The illustrative annual software totals start at USD 16,554 plus EUR 240 with Fathom Team and USD 17,754 plus EUR 240 with Business. They exclude implementation, usage overages and the cost of HubSpot. The guides give acceptance criteria for a custom Fathom-to-Attio handoff that still needs a workspace trial. [Fathom CRM connections](https://www.fathom.ai/integrations-crm) · [Fathom team prices](https://www.fathom.ai/pricing?plan=teams)

The Claude versus Cursor comparisons previously treated Cursor as a single-model editor and described buying both products as typical. All six editions now distinguish Claude chat, Claude Code and Cursor, explain individual pricing and model charges, and include a two-record CRM import exercise. The supporting Cursor profiles also correct the listed API capability, personal pricing and Privacy Mode coverage. [Claude Code](https://code.claude.com/docs/en/overview) · [Cursor plans](https://cursor.com/pricing) · [Cursor Cloud Agents API](https://cursor.com/docs/cloud-agent/api/endpoints) · [Cursor security](https://cursor.com/security)

### 2026-11-02 — Workflow downloads and reproducible examples

An internal review found that the candidate sourcing, forecast prep, renewal playbook and contract redlining guides described integrations or results beyond their downloaded instructions. The hiring-funnel detector also omitted data setup, missed inactive roles and referred to another schedule's output while processing time-to-hire alerts.

Commit `5d9558651d64a40befbde7a2f4766a1b9176e31d` corrects all five guides in English, Spanish, Brazilian Portuguese, German, French and Japanese and updates their five download bundles.

- The hiring detector now reads a documented Ashby API format, uses complete dated snapshots and supplies its PostgreSQL schema. The one-alert fixture queues one alert and zero more on replay. In seven n8n executions using native PostgreSQL, manual test triggers and local model and Slack responses, the larger fixture yielded four distinct deliveries and zero additional calls on replay. Live credentials and wall-clock scheduling still need an operator trial.
- Forecast prep includes two dated CSVs and a local program that reproduces the expected briefing. Candidate sourcing includes a local evidence worksheet with explicit hold handling. The renewal example traces a change from 12 to 8 active seats, out of the same 20, to a named review owner and date.
- Contract redlining includes two fictional Word documents. The review copy has a native replacement and two anchored comments. The verifier checks the accepted and rejected text and preservation of the rest of the fixture. The guides identify the editing tools and human review needed for a real matter.

The examples use fictional records. The guides distinguish the checks performed from live account access, outcome measurement and human approval. Workflow file panels offer Word downloads and treat JSON fixtures as data files.

### 2026-11-02 — Vendor access, module pricing and related shortlists — factual

**Source**: internal editorial review
**Pages**: ZoomInfo and Metaview tool profiles; conversation-intelligence and legal-operations shortlists. All six locales: en, es, pt-BR, de, fr, ja.
**Reported by**: Codex-assisted internal review
**Class**: factual / stale / missing-context
**Severity**: high — capability and pricing premises changed the buying recommendations

**What was wrong**:

- ZoomInfo was marked as having no MCP server. The profiles also asserted regional data superiority, contract norms and numeric scores without a documented evaluation.
- Metaview's Notetaker was described as quote-only, with Sourcing treated as the paid entry point. Application Review billing was incorrectly reduced to a per-user assumption. The MCP description said read-only despite current documentation describing writes and candidate messages.
- The conversation-intelligence shortlist carried unsupported scores, bundle savings and adoption claims. Its Fathom description omitted paid deal/coaching features, and its Metaview framing was inconsistent with the module-specific purchase options.
- The legal-operations shortlist used an outdated Claude Team seat minimum, an unverified combined Claude/Spellbook budget, and unsupported price ratios and buying thresholds. It also described Spellbook as limited to one document despite Associate's multi-document scope.

**Resolution**:

- Fixed in commit `76912887429599822dc156506ebae1b0755f5d26`: refreshed 24 localized pages against current official sources, corrected access and billing scope, removed unsupported ratings and commercial claims, and replaced them with task-specific evaluation criteria.
- The shortlist price labels now use the same qualified pricing information as their articles. Internal links and metadata are localized; meaningful body revision dates are November 2.
- Primary evidence includes [ZoomInfo MCP](https://docs.gtm.ai/docs/connect-to-zoominfo-mcp), [Metaview Notetaker pricing](https://www.metaview.ai/pricing?product=notes), [Application Review pricing](https://www.metaview.ai/pricing?product=application-review), [Metaview MCP actions](https://support.metaview.ai/integrations/mcp-integration/mcp-overview), [Claude pricing](https://claude.com/pricing), and [Spellbook scope/pricing](https://spellbook.com/pricing). Additional product sources are linked beside the relevant claims in each article.
- Reviewed through primary-source checks, an independent editorial pass, locale parity checks, targeted builds and desktop/mobile browser QA. No paid-account benchmark or measured customer outcome is claimed.

**Bar implication**: apply the existing source-verification rules to capability flags, billing units and recommendations derived from prices, including displayed summary labels. Review recurrence at the next quarterly corrections review.
