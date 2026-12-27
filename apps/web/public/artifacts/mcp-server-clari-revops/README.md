# mcp-server-clari-revops

An MCP scaffold for RevOps teams using Clari. It exposes three read-only tools for forecasts, audit events and opportunities.

> **Tested offline with synthetic responses only.** Check the field IDs, event names and permissions in your own organization before using the results in a forecast call.

## What it exposes

- `get_forecast(forecast_id?, time_period?, scope_id?, currency?)` submits a forecast export, polls until `DONE` and returns up to 200 entries. Use a fiscal quarter such as `2026_Q2` or leave the period out for the current quarter.
- `get_pipeline_changes(start_date, end_date, limit?)` filters one audit page using the example event names in `PIPELINE_AUDIT_EVENTS`. It returns matches in the order received (default 100, maximum 200).
- `get_deal_risk(opp_ids)` queries the Opportunity API for up to 100 IDs. Each opportunity can include a `crmScore` object and a `fields` array. Match the field by ID, then check its value and any history in `fields[].trendHistory`.

### Reading partial results

The forecast request sends `exportFormat` set to `JSON` and any optional settings in the body of `POST /export/forecast/{forecastId}`. The [Clari JSON export](https://help.salesloft.com/s/article/How-to-Read-Claris-Export-API-Output) separates `entries` from lookup tables. This sample returns the entries with their IDs and omits the lookup tables. It downloads the full export before applying the 200-entry cap. If `truncated` is true, narrow the scope before using totals.

For audit events, the sample requests twice the desired number of records from `GET /audit/events` and filters `items` locally. It sets `truncated` when `nextLink` indicates another page or when more matches exist on this page than the response limit allows. It never follows or returns that link. An empty result can mean that the first page had no matching event names. Try a shorter window and compare `items[].event` against a known change before drawing conclusions.

## Setup

### 1. Install in a virtual environment

Open the extracted directory containing `pyproject.toml`. Use Python 3.11 or later. Run the synthetic tests before configuring an account. On macOS or Linux, with `python3` pointing to that version, run

```bash
python3 test_server.py
python3 -m venv .venv
.venv/bin/python -m pip install -e .
.venv/bin/python -c "import sys; print(sys.executable)"
```

On Windows use `py -3.11` (or an installed newer version) for the first two commands and `.\.venv\Scripts\python.exe` for the last two. Copy the absolute interpreter path printed by the last command. Keep the extracted directory in place for this editable install.

### 2. Check Clari access

In Clari, open **Settings → API Token → Generate New API Token**. [Clari’s token guide](https://help.salesloft.com/s/article/Generating-a-Token-for-Claris-API) lists `All` and `Field Ingestion`. Confirm the minimum access your organization approves for forecast exports, audit events and opportunities. Stop if that access is unavailable. The sample limits its tools, but a token can grant broader access. Copy the token once into an approved secrets manager.

### 3. Find the forecast tab ID

Open the desired Forecast tab and copy the tab identifier from its URL. [Clari gives `deal_owner` as an example ID](https://help.salesloft.com/s/article/Leverage-Exports-to-Integrate-Claris-Forecasting-with-External-Tools). Use the exact ID from your tab, without the rest of the URL.

### 4. Configure the server environment

#### CLARI_API_TOKEN

Required. The server sends this value as the `apikey` header. Keep the token out of prompts, shell history and project files.

#### CLARI_BASE_URL

The [Clari API reference](https://developer.clari.com/documentation/external_spec) sets the gateway’s `basePath` to `v4` by default. Its document version is `5.0.0`. The sample uses `https://api.clari.com/v4` when this variable is omitted. If you copied an earlier example, check for an explicit override in your shell and desktop configuration.

#### CLARI_FORECAST_ID

Optional default tab ID from step 3. A `forecast_id` argument overrides it for one call. If you omit the default, supply the ID on each forecast call.

#### CLARI_POLL_MAX_ATTEMPTS / CLARI_POLL_INTERVAL_SECONDS

The first status check runs immediately. The defaults allow 12 checks with up to 11 five-second pauses plus HTTP request time. A timeout ends local polling. Check the existing job before submitting another export.

### 5. Register with Claude Desktop

Merge the `clari-revops` entry into `mcpServers` in `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows). Use the absolute path from step 1. Escape Windows backslashes in JSON, e.g. `C:\\path\\to\\bundle\\.venv\\Scripts\\python.exe`.

```json
{
  "mcpServers": {
    "clari-revops": {
      "command": "/absolute/path/to/bundle/.venv/bin/python",
      "args": ["-m", "clari_revops_mcp.server"],
      "env": {
        "CLARI_API_TOKEN": "LOCAL_TOKEN_PLACEHOLDER",
        "CLARI_BASE_URL": "https://api.clari.com/v4",
        "CLARI_FORECAST_ID": "YOUR_TAB_ID",
        "CLARI_POLL_MAX_ATTEMPTS": "12",
        "CLARI_POLL_INTERVAL_SECONDS": "5"
      }
    }
  }
}
```

Set your tab ID or remove its entry. Values in this file are plain text. Prefer an approved local launcher that supplies `CLARI_API_TOKEN` at runtime and runs the same interpreter and module. In that case set `command` to the launcher's absolute path and remove `args` and the token entry from `env`. Only use a local token value in the file if your organization permits that storage. Fully restart Claude Desktop and check for three tools under `clari-revops`.

### 6. Register with Claude Code

For a project registration, merge this separate example into `.mcp.json` at the project root. [Claude Code expands environment variables](https://code.claude.com/docs/en/mcp) in this file. Keep the references literal in the JSON. Before starting Claude Code, set `CLARI_PYTHON` to the interpreter path from step 1 and supply `CLARI_API_TOKEN` through your approved environment. An unset reference can remain literal. Pass `forecast_id` on each call unless you’ve configured a default.

```json
{
  "mcpServers": {
    "clari-revops": {
      "type": "stdio",
      "command": "${CLARI_PYTHON}",
      "args": ["-m", "clari_revops_mcp.server"],
      "env": {
        "CLARI_API_TOKEN": "${CLARI_API_TOKEN}",
        "CLARI_BASE_URL": "https://api.clari.com/v4"
      }
    }
  }
}
```

Review the project configuration before approving the server in an interactive session. Check its status in `/mcp`. For a private registration instead, run the following from the intended project only if you have the launcher described in step 5.

```bash
claude mcp add --scope local --transport stdio clari-revops -- "/absolute/path/to/approved-clari-launcher"
```

### 7. Sanity-check invocations

Use a test scope approved for your AI client. First, ask for a short audit window containing a known change. Check `truncated` and confirm the event is present. Then request a forecast for a known tab and match a specific field, user and period against Clari. Confirm that the IDs and values agree before relying on the sample.

## Security model

**Token scope.** Confirm effective permissions with your Clari administrator. A token name cannot restrict access. Clari revokes a user’s tokens when that user is deactivated. Revoke unused tokens from the API Token tab.

**What this server reads.** Forecast entries, matching audit records and opportunity details may contain identifying information. The server submits export jobs and reads the results. It has no tools for changing forecast values or ingesting data.

**Token storage.** The token is read from the environment variable `CLARI_API_TOKEN`. Never commit it to source control. For production use, store it in a secrets manager (Vault, AWS Secrets Manager, 1Password CLI) and inject it at runtime.

**Data in Claude's context.** Every tool call returns structured text that Claude reads as context. If your Clari instance contains PII (customer names, contact details), that data will pass through Claude's API. Review your AI/data-processing policy with your security team before enabling this for a full org.

## Known limits and numbered TODOs before production use

Before submitting an export, check [Clari’s `GET /admin/limits` response](https://developer.clari.com/documentation/external_spec) separately. `jobs.availableConcurrentLimit` counts free slots for concurrent exports. `jobs.availableMonthlyQuota` counts exports left in the organization’s rolling 30-day quota. The sample does not check either limit automatically. It rejects more than 100 IDs in a single `get_deal_risk` call.

- [ ] Implement OAuth / refresh-token flow as an alternative to static tokens, for orgs that rotate credentials.
- [ ] Check both limits before submitting a job. If either is zero, wait for capacity and recheck before submitting.
- [ ] Split `get_deal_risk` calls into batches of 100 when more than 100 IDs are supplied.
- [ ] Add `get_admin_limits` tool so users can check org quota before running large export jobs.
- [ ] Add structured logging (one JSON line per tool call: name, args hash, duration ms, HTTP status).
- [ ] Write integration tests against a Clari sandbox or staging environment.
- [ ] Add `--dry-run` flag that returns the constructed request payload without making the HTTP call.
- [ ] Validate `CLARI_FORECAST_ID` against the org on first run; fail loud if the ID does not resolve.
