# Interview scheduling conflict resolver for n8n

This **inactive example** suggests up to three interview times for a recruiter to review. It never books a meeting, reserves a slot or contacts a candidate. The sample has no confirmed candidate times. On its normal path it stops before Google Calendar. Both Slack templates and the separate schedule trigger are disabled.

## Try it with synthetic data

From the repository root, run `node --test scripts/interview-scheduling-resolver.test.mjs` with Node.js 22. The tests read the downloaded workflow's actual Code nodes and expressions, with local stand-ins for n8n items, the clock and Calendar responses. They do not run the webhook, verify signatures, import the workflow, connect credentials or send messages.

For a visual inspection, import `interview-scheduling-resolver-n8n.json` into an isolated n8n workspace. Keep it inactive. Check execution order `v1`, timezone `America/New_York` and both decision nodes. Keep live credentials disconnected. Inspect paths with synthetic items and replace network nodes with local stubs in a disposable copy. An inactive workflow can still make requests if run manually.

## Required inputs

The webhook path checks a signed `candidate_stage_change` snapshot. It requires an active `payload.application`, a single unambiguous `application.current_stage` and **exactly one interview** in that stage, with status `to_be_scheduled`. The application, stage and interview each need a positive numeric ID. Competing stages, a rejection date, a prospect or an existing interview start require manual review.

The [Greenhouse event example](https://docs.greenhouse.io/webhooks.html#candidate-stage-change) can identify interviewers by ID alone and put the recruiter under `application.candidate`. The existing extractor cannot supply all calendar addresses from that shape. Missing emails stop the check. Never guess an address or alter the signed input. **Before live use, adapt the downstream mapping and panel check** to join trusted records to the verified identities, recheck current eligibility and panel membership in the ATS, and deduplicate deliveries. A delayed or replayed snapshot cannot establish that an interview is still unbooked.

The sample expects the extractor to supply the recruiter email, and every interviewer to have an email on the verified stage. The panel must fit in one request of at most 50 distinct individual calendars. Groups are unsupported. No code can discover a person omitted entirely from the upstream event.

`Candidate Availability Intake` returns `source: "sample"` and no windows. Replace that node's implementation, keeping its name, with a trusted lookup for that application, stage and interview. Bind the confirmation to all three IDs as exact decimal strings when collecting availability. Never attach new stage or interview IDs to old windows. Return **exactly one item** even when confirmation is absent, so the manual branch can run. Only use `confirmed` for current times explicitly provided by that candidate. An example of the shape for a local test follows.

```json
{
  "source": "confirmed",
  "applicationId": "123",
  "stageId": "45",
  "interviewId": "67",
  "candidateWindows": [
    {
      "start": "2027-01-05T09:00:00-05:00",
      "end": "2027-01-05T11:00:00-05:00"
    }
  ]
}
```

Supply RFC 3339 timestamps with seconds, at most three fractional digits and either UTC `Z` or the correct New York offset for that instant. Convert confirmed availability in other zones to UTC first. Never assume working hours, reuse the example as availability or guess which of two repeated clock times the candidate meant.

## When a time is eligible

1. **Calendar Request Ready?** requires the eligible event, matching confirmation, nonempty windows and complete panel. Its false output bypasses Calendar and goes to the disabled manual template.
2. **Google Calendar — freeBusy Query** uses HTTP Request v4.2 in JSON mode with `jsonBody` set to `={{ $json.request }}`. The [Google freeBusy request](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query) contains the recruiter and each interviewer once. It spans 14 New York calendar dates, from tomorrow at midnight up to but excluding midnight after day 14. With [n8n's Luxon clock](https://docs.n8n.io/code/cookbook/luxon/), a spring change gives 335 hours and an autumn change gives 337.
3. **Resolve Conflicts** requires one response covering those exact instants, with an explicit valid `busy` array for every requested individual. An empty array means no known conflict. One missing calendar, error or malformed interval invalidates the entire result. No partial panel is offered.
4. Each hour must fit inside the query and a single confirmed window. A busy interval blocks the time from its start up to, but excluding, its end. Starts align to :00 or :30. Options never overlap each other. The scan skips starts crossing noon in New York, clock changes and ambiguous repeated hours. It favors earlier local starts, fewer recruiter busy blocks that day and the first ten eligible options. **Slots Found?** sends only a true result to the proposal template. Times include their New York offsets. Always recheck availability before booking.

## Manual follow-up

| Reason | Next step for the coordinator |
| --- | --- |
| `candidate_confirmation_required` | Check the application match and obtain confirmed times. |
| `eligibility_recheck_required` | Recheck the event, application, stage and sole interview in the ATS. Get fresh confirmation for that interview. |
| `panel_incomplete` | Verify each interviewer and recruiter, correct missing addresses or handle the panel manually. |
| `invalid_candidate_windows` | Confirm the original instants, offset and interval order with the candidate. |
| `calendar_recheck_required` | Recheck access, panel membership and response coverage privately, then rerun the full check. |
| `no_common_availability` | Ask for new windows or coordinate manually. |

Transport, credential or execution failures can halt the workflow before either template. Treat a stopped or empty run as requiring manual review. Neither template sends anything in the download. The resolver returns fixed reasons and an application reference without calendar IDs, provider errors or names. The workflow requests no saved manual, success or error execution data. The webhook, request and intermediate node data still contain personal information. Restrict access, review platform logging and retention, and avoid copying payloads or pinning real data.

## Check before any real integration

- **Greenhouse.** The signing node is unchanged. Check the actual event shape, original request bytes, supported secret access for `GREENHOUSE_WEBHOOK_SECRET` and signing runtime in the target n8n version. The parallel **Respond 202 Accepted** branch does not establish that verification or processing succeeded. [Greenhouse's retry policy](https://docs.greenhouse.io/webhooks.html#retry-policy) treats non-200 responses as failures. Keep this disconnected until verified receipt, durable acceptance, correct acknowledgment and duplicate handling are tested together.
- **Calendar.** The `PLACEHOLDER_GOOGLE_CAL_CRED_ID` reference is for Google Calendar OAuth2. Confirm approved read access to each individual calendar. Check the actual JSON body, response envelope and HTTP failure behavior with a local stub before any use.
- **Slack.** The disabled message nodes use native `slackApi` access-token credentials (`PLACEHOLDER_SLACK_CRED_ID`) and `PLACEHOLDER_PRIVATE_CHANNEL_ID`. Inspect the rendered text, destination and permissions before considering delivery. Treat even the application reference as private.
- **Backstop.** The separate disabled weekday example uses a placeholder Harvest credential (`PLACEHOLDER_GREENHOUSE_CRED_ID`) and stops at **Split Into Items**. It does not replay missed events. Verify endpoint compatibility, response shape, pagination, status filtering and duplicate handling independently.

As an import check with a synthetic clock on January 4, 2027 in New York, the example confirmed window, a matching eligible event and two accessible calendars with `busy: []` yield 09:00 and 10:00. A panelist busy until 09:30 leaves only 09:30. Removing one calendar or corrupting one interval must produce no proposals. Repeat the spring and autumn fixtures in the test file. These checks complement the local tests. No live integration or import is certified by this example.
