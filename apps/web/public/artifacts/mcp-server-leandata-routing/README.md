# leandata-routing-mcp

A local MCP server with five tools for reading LeanData routing records in Salesforce. Use it when you need a restricted view of Salesforce rows under an approved service identity, for example to compare the count for a routing graph with the current processing queue. It cannot change assignments or book meetings.

> **Not runtime-tested against a live LeanData org.** Check the decision below before installing anything. The numbered checks at the end are prerequisites for considering production use.

## Can the official connector answer the question?

[LeanData MCP (beta)](https://support.leandata.com/s/article/LeanData-MCP) can already explain a record’s owner, trace routing history and group counts and errors. For those questions, check the following first.

- LeanData documents version 10.x and the LeanData Connection package. Orchestration Premium includes MCP. For BookIt alone, confirm eligibility with the account team.
- Routing answers require a LeanData admin with the LeanData Custom Objects Full Access permission set, cloud audit logs and a deployed graph. Salesforce admin status alone is insufficient. A BookIt user without that admin role gets scheduling tools, and receiving routed leads alone gives no access.
- Existing BookIt MCP connections retain their original tools. They do not gain routing tools automatically. The old connector is unsupported for new setups. Eligible admins need the current connector and their own Salesforce sign-in.
- The official routing questions are read-only. Other tools on that connector can change data. Review the allowed actions with your admin before enabling a connector.

For a weekly report, try a native Salesforce report first. [LeanData’s audit guide](https://support.leandata.com/s/article/Audit-Logs) distinguishes its 24-month cloud history from the records retained in Salesforce for the configured period. This scaffold queries only those Salesforce records visible to its execution user. An empty result cannot establish that a record never routed.

## Salesforce prerequisites

Have your Salesforce administrator review the intended sandbox, the client application and its effective permissions first. This package implements OAuth client credentials. [Salesforce restricts creation of Connected Apps since Spring ’26](https://developer.salesforce.com/docs/platform/api-rest/guide/intro-oauth-and-connected-apps.html) and recommends External Client Apps. An existing approved Connected App can still be used if it supports this flow. If the flow is unavailable or unapproved, stop here.

1. For a new integration, have the admin review an **External Client App** with the client credentials flow and a dedicated **Run As** user. Follow the org’s approval policy. The client must be permitted to use the Salesforce API.
2. Keep the execution user limited to the approved read-only objects, records and fields. Include only the routing log and the specific fields needed for the test. The separate queue count is optional. No routing changes, scheduling rights or extra data access are required to test the log reader.
3. Confirm the sandbox My Domain base URL and use your approved secret manager to provide the app settings to the server process only. Do not put keys or secrets in chat, shell history, source files or a shared MCP configuration.

## Install

Extract the ZIP into a dedicated directory. From the directory containing `pyproject.toml`, use a Python 3.11+ virtual environment.

```bash
python -m pip install -e .
```

## Environment variables

| Variable | Default | What to provide |
|---|---|---|
| `SF_CLIENT_ID` | Required | Approved app’s consumer key, supplied by the administrator through the secret manager |
| `SF_CLIENT_SECRET` | Required | Matching consumer secret, delivered to this process through the same approved channel |
| `SF_LOGIN_URL` | Generic Salesforce login host | Set explicitly to the approved sandbox My Domain origin. Use the base URL without a trailing slash. The code appends the token path |
| `SF_API_VERSION` | `v61.0` | REST API version supported by the target org |
| `LD_LOG_OBJECT` | `LeanData__Log__c` | Routing log API name confirmed by the admin |
| `LD_QUEUE_OBJECT` | `LeanData__CC_Inserted_Object__c` | Verify the processing queue API name before testing throughput |
| `LD_MAX_ROWS` | `200` | Positive limit on explicit history and error requests and grouped throughput results. See check 5 |
| `LD_HTTP_TIMEOUT` | `30` | HTTP timeout in seconds, set according to the test environment |

## Register with Claude

First check how the client starts local stdio processes. These examples assume your approved environment supplies the settings above to the server process. A desktop app may not inherit a terminal’s environment. If you have no approved way to supply these settings, stop before registering.

For Claude Desktop, merge this example into `claude_desktop_config.json`. Replace the illustrative path with the absolute path to Python in your virtual environment.

```json
{
  "mcpServers": {
    "leandata-routing": {
      "command": "/absolute/path/to/venv/bin/python",
      "args": ["-m", "leandata_routing_mcp.server"]
    }
  }
}
```

For [Claude Code](https://code.claude.com/docs/en/mcp), use the same Python path for local registration.

```bash
claude mcp add --scope local --transport stdio leandata-routing -- /absolute/path/to/venv/bin/python -m leandata_routing_mcp.server
```

## Sanity check

Use only synthetic records in an approved test environment. Start with this request.

> Run `describe_routing_log`. Show the candidate graph and error fields and the lookup fields. Stop before querying any records.

Confirm the candidates with the admin. A missing match can reflect naming conventions or permissions. Do not broaden access to make this test pass. If the process reports missing settings, check how the client launches the server without printing any values.

Then try a known synthetic case. The sample below illustrates the input shape only. Supply the actual 15- or 18-character ID of the synthetic test record in your sandbox.

```json
{"record_id":"00Q000000000001","limit":1}
```

Call `get_routing_history` with that input. Check that the newest matching row belongs to the intended record and that its owner and timestamp agree with the test fixture. Stop if unexpected fields appear or if the result cannot be reconciled.

## Tools and request costs

These are normal data API reads for a successful lookup after the metadata cache is warm. The first lookup adds one `describe` request per log object and process. Authentication, retries and validation failures can change the total. The [Salesforce API allocation](https://developer.salesforce.com/docs/platform/salesforce-app-limits-cheatsheet/guide/salesforce-app-limits-platform-api.html) is shared across the org and depends on edition, license types and purchased capacity.

| Tool | Normal queries | What to expect |
|---|---:|---|
| `describe_routing_log` | 0 | Cached field roles and lookup candidates |
| `get_routing_history` | 1 | Rows referencing the record through a visible lookup other than `OwnerId`, newest first |
| `explain_assignment` | 1 | Populated values on a single log row, with a much wider field selection |
| `find_routing_errors` | 1 | Rows with populated candidate error fields. Check the names reported in the header |
| `get_routing_throughput` | 2 | Counts by graph, or one total if no graph field matches, followed by a separate queue count |

A first throughput call can therefore make three data requests. An unreadable queue can leave a valid count with an unavailable backlog. A missing lookup or error field can stop a search before its query. After the cache is warm, one history check and one throughput check normally use three queries together.

## Security model

- The tools query Salesforce through the Run As identity. Anyone who can invoke this process may receive data visible to that identity. Restrict local access and approve the model client and its transcript handling before use.
- The code has no tool for writing Salesforce records. This does not restrict the permissions of the underlying app or other connectors.
- Results and errors can enter the conversation. Use synthetic data for checks, review field visibility and stop if sensitive data could reach a transcript.

## Known limits to check before production

1. **Verify the package locally.** This is an untested scaffold. Compare all five tools with known synthetic cases in a sandbox, including a record with no visible history.
2. **Check field matching.** Graph and role hints are heuristic. A reference can point to a matched account rather than the routed record. Confirm the correct lookup before attributing an assignment.
3. **Test a known error.** The filter inspects API names on text, textarea and picklist fields. A populated candidate can be unrelated to failure. Despite the fallback message, this version has no environment variable to override error fields. Stop if the mapping is wrong.
4. **Check the time window.** Query dates use UTC midnight when no time is supplied. Both ends are inclusive. Check the Salesforce retention period and the user’s visibility before interpreting missing rows.
5. **Bound the result.** Omitted limits default to 20 history rows or 50 error rows even when `LD_MAX_ROWS` is lower. Pass explicit positive limits for smaller samples. Only the first query page is returned. Lists select up to 40 fields, but `explain_assignment` requests all visible fields except address and location types.
6. **Check queue semantics.** The backlog is a current snapshot, independent of the historical count window. An unavailable queue is unknown, never zero.
7. **Budget the calls.** No daily request counter or stop threshold is built in. Check the org allocation and the model’s usage policy before scheduling anything.
8. **Refresh field metadata.** Restart the process after schema or permission changes and inspect `describe_routing_log` again.
