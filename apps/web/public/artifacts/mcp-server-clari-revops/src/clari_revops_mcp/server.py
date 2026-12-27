"""
clari-revops-mcp — MCP server for Clari revenue-operations workflows.

Exposes three read-only tools:
  - get_forecast: submits a Forecast export job, polls until DONE, returns rows
  - get_pipeline_changes: fetches audit events for stage/amount/close-date changes
  - get_deal_risk: fetches opportunities with crmScore and fields[].trendHistory when available

All tools are read-only. No ingestion, no mutation.

Clari API reference: https://developer.clari.com/documentation/external_spec
Authentication: apikey header (Account Settings → API Token)

STATUS: scaffold — offline fixtures only. Adapt forecast IDs, field names, and
polling parameters to your org before use. See README.md for setup instructions.

Run as: python -m clari_revops_mcp.server
"""

from __future__ import annotations

import asyncio
import os
from typing import Any

import httpx
from mcp.server import Server
from mcp.server.stdio import stdio_server
from mcp.types import TextContent, Tool

# ----- Configuration (read from env at startup) -----

CLARI_API_TOKEN = os.environ.get("CLARI_API_TOKEN")
CLARI_BASE_URL = os.environ.get("CLARI_BASE_URL", "https://api.clari.com/v4").rstrip("/")
CLARI_FORECAST_ID = os.environ.get("CLARI_FORECAST_ID", "")

# Async job polling: how many attempts and how long to wait between them.
# The first poll is immediate. Request durations add to the pauses between polls.
CLARI_POLL_MAX_ATTEMPTS = int(os.environ.get("CLARI_POLL_MAX_ATTEMPTS", "12"))
CLARI_POLL_INTERVAL_SECONDS = float(os.environ.get("CLARI_POLL_INTERVAL_SECONDS", "5"))

# Hard cap on records returned per tool call to keep response payloads tractable.
MAX_RECORDS = 200

# Illustrative filters only. Check these event names against a known change in your org.
PIPELINE_AUDIT_EVENTS = [
    "OPPORTUNITY_STAGE_CHANGED",
    "OPPORTUNITY_AMOUNT_CHANGED",
    "OPPORTUNITY_CLOSE_DATE_CHANGED",
    "OPPORTUNITY_OWNER_CHANGED",
    "ADJUSTMENT_CREATED",
    "ADJUSTMENT_UPDATED",
]


def require_config() -> None:
    if not CLARI_API_TOKEN:
        raise RuntimeError(
            "CLARI_API_TOKEN env var is required. "
            "Generate a token in Clari Account Settings → API Token."
        )
    if not CLARI_BASE_URL:
        raise RuntimeError("CLARI_BASE_URL env var is required.")


def auth_headers() -> dict[str, str]:
    return {
        "apikey": CLARI_API_TOKEN or "",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }


# ----- Clari REST helpers -----


async def clari_get(path: str, params: dict[str, Any] | None = None) -> Any:
    """GET request against the Clari API."""
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.get(
            f"{CLARI_BASE_URL}{path}",
            headers=auth_headers(),
            params=params,
        )
        r.raise_for_status()
        return r.json() if r.content else {}


async def clari_post(path: str, body: dict[str, Any]) -> Any:
    """POST request against the Clari API."""
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.post(
            f"{CLARI_BASE_URL}{path}",
            headers=auth_headers(),
            json=body,
        )
        r.raise_for_status()
        return r.json() if r.content else {}


async def clari_patch(path: str, body: dict[str, Any]) -> Any:
    """PATCH request against the Clari API (used for job cancellation)."""
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.patch(
            f"{CLARI_BASE_URL}{path}",
            headers=auth_headers(),
            json=body,
        )
        r.raise_for_status()
        return r.json() if r.content else {}


# ----- Async job helpers -----


async def submit_forecast_export(
    forecast_id: str,
    time_period: str | None = None,
    scope_id: str | None = None,
    currency: str | None = None,
) -> str:
    """
    Submit a Forecast export job via POST /export/forecast/{forecastId}.
    Returns the jobId string.

    Clari's Forecast API is asynchronous: you submit a job, get a jobId,
    poll GET /export/jobs/{jobId} until status=DONE, then download
    GET /export/jobs/{jobId}/results.
    """
    body: dict[str, Any] = {"exportFormat": "JSON"}
    if time_period:
        body["timePeriod"] = time_period
    if scope_id:
        body["scopeId"] = scope_id
    if currency:
        body["currency"] = currency

    # Clari documents the optional export settings as a JSON request body.
    data = await clari_post(f"/export/forecast/{forecast_id}", body)
    job_id = data.get("jobId") if isinstance(data, dict) else None
    if not isinstance(job_id, str) or not job_id.strip():
        raise ValueError("Clari forecast export did not return a jobId.")
    return job_id


async def poll_export_job(job_id: str) -> dict[str, Any]:
    """
    Poll GET /export/jobs/{jobId} until status=DONE (or a terminal failure).
    Returns the completed job object.

    Terminal statuses per Clari API spec: DONE, FAILED, CANCELLED, ABORTED.
    SCHEDULED and STARTED are in-progress.
    """
    for attempt in range(CLARI_POLL_MAX_ATTEMPTS):
        job = await clari_get(f"/export/jobs/{job_id}")
        status = job.get("status") if isinstance(job, dict) else None
        if status == "DONE":
            return job
        if status in ("FAILED", "CANCELLED", "ABORTED"):
            raise RuntimeError(f"Clari export job {job_id} ended with status={status}.")
        if status not in ("SCHEDULED", "STARTED"):
            raise ValueError("Unrecognized Clari export job status.")
        if attempt < CLARI_POLL_MAX_ATTEMPTS - 1:
            await asyncio.sleep(CLARI_POLL_INTERVAL_SECONDS)

    raise TimeoutError(
        f"Clari export job {job_id} did not complete in {CLARI_POLL_MAX_ATTEMPTS} polls. "
        f"Raise CLARI_POLL_MAX_ATTEMPTS (currently {CLARI_POLL_MAX_ATTEMPTS}) "
        "in your environment to extend the polling window."
    )


async def download_export_results(job_id: str) -> Any:
    """
    Download GET /export/jobs/{jobId}/results once status=DONE.
    Returns the parsed JSON response.
    """
    return await clari_get(f"/export/jobs/{job_id}/results")


# ----- Server + tool registry -----

server = Server("clari-revops")


@server.list_tools()
async def list_tools() -> list[Tool]:
    return [
        Tool(
            name="get_forecast",
            description=(
                "Submit a Clari Forecast export job, poll until DONE, and return "
                "up to 200 entries. Check truncated before interpreting totals. Read-only. "
                "Uses CLARI_FORECAST_ID from env if forecast_id is not supplied."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "forecast_id": {
                        "type": "string",
                        "description": (
                            "Clari forecast tab ID (from the Forecast tab URL). "
                            "Defaults to CLARI_FORECAST_ID env var."
                        ),
                    },
                    "time_period": {
                        "type": "string",
                        "description": (
                            "Fiscal quarter for the forecast, e.g. '2026_Q2'. "
                            "Omit to use Clari's current period default."
                        ),
                    },
                    "scope_id": {
                        "type": "string",
                        "description": (
                            "Scope ID to filter by team or segment. "
                            "Omit to use the default scope."
                        ),
                    },
                    "currency": {
                        "type": "string",
                        "description": "ISO 4217 currency code, e.g. 'USD'. Defaults to org currency.",
                    },
                },
            },
        ),
        Tool(
            name="get_pipeline_changes",
            description=(
                "Filter the first page of Clari audit events using the sample event names. "
                "Returns up to 200 matches. Check truncated before interpreting an empty result."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "start_date": {
                        "type": "string",
                        "description": "ISO 8601 date or datetime, e.g. '2026-05-01' or '2026-05-01T00:00:00Z'.",
                    },
                    "end_date": {
                        "type": "string",
                        "description": "ISO 8601 date or datetime, e.g. '2026-05-22' or '2026-05-22T23:59:59Z'.",
                    },
                    "limit": {
                        "type": "integer",
                        "default": 100,
                        "minimum": 1,
                        "maximum": MAX_RECORDS,
                        "description": "Max events to return (1–200).",
                    },
                },
                "required": ["start_date", "end_date"],
            },
        ),
        Tool(
            name="get_deal_risk",
            description=(
                "Fetch up to 100 CRM opportunities by ID. Each can include a crmScore "
                "object and a fields array. Look for each field's history in "
                "fields[].trendHistory when available. Read-only."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "opp_ids": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "List of CRM opportunity IDs (max 100).",
                        "maxItems": 100,
                    },
                },
                "required": ["opp_ids"],
            },
        ),
    ]


# ----- Tool dispatch -----


@server.call_tool()
async def call_tool(name: str, arguments: dict[str, Any]) -> list[TextContent]:
    require_config()

    # ------------------------------------------------------------------
    # get_forecast
    # ------------------------------------------------------------------
    if name == "get_forecast":
        forecast_id = arguments.get("forecast_id") or CLARI_FORECAST_ID
        if not forecast_id:
            raise ValueError(
                "forecast_id is required either as an argument or via the "
                "CLARI_FORECAST_ID environment variable."
            )

        time_period = arguments.get("time_period")
        scope_id = arguments.get("scope_id")
        currency = arguments.get("currency")

        # Step 1: submit the export job
        job_id = await submit_forecast_export(
            forecast_id=forecast_id,
            time_period=time_period,
            scope_id=scope_id,
            currency=currency,
        )

        # Step 2: poll until DONE
        await poll_export_job(job_id)

        # Step 3: download results
        results = await download_export_results(job_id)

        # Clari's JSON export separates entries from lookup tables (users, fields, etc.).
        # Keep the sample's list and rows formats for callers using adapted exports.
        rows = results
        if isinstance(results, dict):
            rows = results.get("entries", results.get("rows"))
        if not isinstance(rows, list) or not all(isinstance(row, dict) for row in rows):
            raise ValueError("Expected a Clari forecast export with an entries array.")

        return [
            TextContent(
                type="text",
                text=str(
                    {
                        "job_id": job_id,
                        "forecast_id": forecast_id,
                        "time_period": time_period,
                        "rows_returned": min(len(rows), MAX_RECORDS),
                        "truncated": len(rows) > MAX_RECORDS,
                        "data": rows[:MAX_RECORDS],
                    }
                ),
            )
        ]

    # ------------------------------------------------------------------
    # get_pipeline_changes
    # ------------------------------------------------------------------
    if name == "get_pipeline_changes":
        start_date = arguments["start_date"]
        end_date = arguments["end_date"]
        limit = arguments.get("limit", 100)
        if type(limit) is not int or not 1 <= limit <= MAX_RECORDS:
            raise ValueError(f"limit must be an integer from 1 to {MAX_RECORDS}.")

        # Read one bounded page. Never forward the API key to a response-supplied URL.
        raw = await clari_get(
            "/audit/events",
            params={
                "dateFrom": start_date,
                "dateTo": end_date,
                "limit": limit * 2,
            },
        )

        items = raw.get("items") if isinstance(raw, dict) else raw
        next_link = raw.get("nextLink") if isinstance(raw, dict) else None
        if not isinstance(items, list) or (next_link is not None and not isinstance(next_link, str)):
            raise ValueError("Expected a Clari audit page with an items array.")
        matches = []
        for item in items:
            event = item.get("event") if isinstance(item, dict) else None
            if not isinstance(event, str) or not event.strip():
                raise ValueError("Expected an event name on every Clari audit item.")
            if event in PIPELINE_AUDIT_EVENTS:
                matches.append(item)

        return [
            TextContent(
                type="text",
                text=str(
                    {
                        "start_date": start_date,
                        "end_date": end_date,
                        "events_returned": min(len(matches), limit),
                        "truncated": bool(next_link) or len(matches) > limit,
                        "event_types_filtered": PIPELINE_AUDIT_EVENTS,
                        "events": matches[:limit],
                    }
                ),
            )
        ]

    # ------------------------------------------------------------------
    # get_deal_risk
    # ------------------------------------------------------------------
    if name == "get_deal_risk":
        opp_ids: list[str] = arguments.get("opp_ids", [])
        if not opp_ids:
            raise ValueError("opp_ids must be a non-empty list of opportunity IDs.")
        if len(opp_ids) > 100:
            raise ValueError(
                f"get_deal_risk accepts up to 100 opportunity IDs per call; "
                f"{len(opp_ids)} were supplied. "
                "Batch your IDs into chunks of 100."
            )

        # Clari Opportunity API: GET /opportunity?oppId=id1&oppId=id2...
        # The `oppId` parameter is repeatable (array).
        # httpx handles list params natively when passed as a list of tuples.
        params: list[tuple[str, str]] = [("oppId", oid) for oid in opp_ids]

        raw = await clari_get("/opportunity", params=params)  # type: ignore[arg-type]

        # Clari returns an array of opportunities. A field can have its own history.
        # { id, crmScore: {...}, fields: [{ id, value, trendHistory: [...] }] }
        opps = raw if isinstance(raw, list) else raw.get("opportunities", raw)

        return [
            TextContent(
                type="text",
                text=str(
                    {
                        "opp_ids_requested": opp_ids,
                        "opps_returned": len(opps) if isinstance(opps, list) else "n/a",
                        "opportunities": opps,
                    }
                ),
            )
        ]

    raise ValueError(f"Unknown tool: {name}")


# ----- Entrypoint -----


async def main() -> None:
    require_config()
    async with stdio_server() as (read, write):
        await server.run(read, write, server.create_initialization_options())


if __name__ == "__main__":
    asyncio.run(main())
