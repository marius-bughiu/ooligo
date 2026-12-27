"""Offline contract checks. No installed MCP SDK, API token or Clari account required."""

import ast
import importlib.util
import os
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, Mock, patch


def load_sample(**env):
    # Exercise the actual dispatch functions with a fake HTTP client and no SDK registration.
    registry = Mock()
    registry.list_tools.return_value = registry.call_tool.return_value = lambda fn: fn
    client = AsyncMock()
    client.__aenter__.return_value = client
    modules = {
        "httpx": SimpleNamespace(AsyncClient=Mock(return_value=client)),
        "mcp.server": SimpleNamespace(Server=Mock(return_value=registry)),
        "mcp.server.stdio": SimpleNamespace(stdio_server=None),
        "mcp.types": SimpleNamespace(TextContent=SimpleNamespace, Tool=SimpleNamespace),
    }
    source = Path(__file__).parent / "src/clari_revops_mcp/server.py"
    spec = importlib.util.spec_from_file_location("sample", source)
    sample = importlib.util.module_from_spec(spec)
    with patch.dict(sys.modules, modules), patch.dict(
        os.environ, dict(CLARI_API_TOKEN="fixture", CLARI_POLL_INTERVAL_SECONDS="0", **env),
        clear=True,
    ):
        spec.loader.exec_module(sample)
    return sample, client


def response(payload):
    return Mock(content=True, json=Mock(return_value=payload))


WINDOW = {"start_date": "2026-04-01", "end_date": "2026-04-02"}
MATCH = {"event": "OPPORTUNITY_STAGE_CHANGED"}


class ClariSample(unittest.IsolatedAsyncioTestCase):
    async def test_forecast_contract(self):
        sample, client = load_sample()
        client.post.return_value = response({"jobId": "sample-job"})
        rows = [
            {"userId": f"u{n}", "fieldId": "commit", "timePeriodId": "2026_Q2",
             "timeFrameId": "week-1", "forecastValue": n}
            for n in range(201)
        ]
        client.get.side_effect = [
            response({"status": "STARTED"}), response({"status": "DONE"}),
            response({"entries": rows, "users": [{"name": "unneeded lookup"}]}),
        ]
        result, = await sample.call_tool("get_forecast", {
            "forecast_id": "sample-id", "time_period": "2026_Q2",
            "scope_id": "region", "currency": "USD",
        })
        root = "https://api.clari.com/v4/export"
        client.post.assert_awaited_once_with(
            f"{root}/forecast/sample-id", headers=sample.auth_headers(),
            json={"exportFormat": "JSON", "timePeriod": "2026_Q2",
                  "scopeId": "region", "currency": "USD"},
        )
        self.assertEqual(client.post.await_args.kwargs["headers"]["apikey"], "fixture")
        job = f"{root}/jobs/sample-job"
        self.assertEqual([c.args[0] for c in client.get.await_args_list], [job, job, job + "/results"])
        data = ast.literal_eval(result.text)
        self.assertEqual(data["data"], rows[:200])
        self.assertEqual(data["rows_returned"], 200)
        self.assertTrue(data["truncated"])
        self.assertNotIn("unneeded lookup", result.text)

    async def test_gateway_override_and_minimal_export(self):
        sample, client = load_sample(CLARI_BASE_URL="https://example.invalid/custom/")
        client.post.return_value = response({"jobId": "j"})
        client.get.side_effect = [response({"status": "DONE"}), response({"entries": []})]
        result, = await sample.call_tool("get_forecast", {"forecast_id": "id"})
        client.post.assert_awaited_once_with(
            "https://example.invalid/custom/export/forecast/id", headers=sample.auth_headers(),
            json={"exportFormat": "JSON"},
        )
        self.assertFalse(ast.literal_eval(result.text)["truncated"])

    async def test_audit_filters_first_page_without_returning_or_following_links(self):
        sample, client = load_sample()
        other = {"event": "OTHER"}
        for items, link, expected, truncated in [
            ([], None, [], False),
            ([other, MATCH], None, [MATCH], False),
            ([other, MATCH], "https://example.invalid/page2", [MATCH], True),
            ([other], "https://example.invalid/page2", [], True),
            ([MATCH, MATCH], None, [MATCH], True),
        ]:
            with self.subTest(items=items, link=link):
                client.get.reset_mock()
                client.get.return_value = response({"items": items, "nextLink": link})
                result, = await sample.call_tool("get_pipeline_changes", {**WINDOW, "limit": 1})
                client.get.assert_awaited_once_with(
                    "https://api.clari.com/v4/audit/events", headers=sample.auth_headers(),
                    params={"dateFrom": WINDOW["start_date"], "dateTo": WINDOW["end_date"], "limit": 2},
                )
                data = ast.literal_eval(result.text)
                self.assertEqual(data["events"], expected)
                self.assertEqual(data["events_returned"], len(expected))
                self.assertEqual(data["truncated"], truncated)
                self.assertNotIn("example.invalid", result.text)

    async def test_invalid_limits_are_rejected_before_fetching(self):
        sample, client = load_sample()
        for limit in [True, 0, 201, 2.5]:
            with self.subTest(limit=limit), self.assertRaises(ValueError):
                await sample.call_tool("get_pipeline_changes", {**WINDOW, "limit": limit})
        client.get.assert_not_awaited()

    async def test_export_stops_on_missing_id_or_unsuccessful_status(self):
        sample, client = load_sample(CLARI_POLL_MAX_ATTEMPTS="2")
        client.post.return_value = response({})
        with self.assertRaises(ValueError):
            await sample.call_tool("get_forecast", {"forecast_id": "id"})
        client.get.assert_not_awaited()
        client.post.return_value = response({"jobId": "j"})
        for status, error in [
            ("FAILED", RuntimeError), ("SCHEDULED", TimeoutError), ("unknown", ValueError),
        ]:
            with self.subTest(status=status):
                client.get.reset_mock()
                client.get.return_value = response({"status": status})
                with self.assertRaises(error):
                    await sample.call_tool("get_forecast", {"forecast_id": "id"})
                self.assertEqual(client.get.await_count, 2 if status == "SCHEDULED" else 1)
                self.assertTrue(all(c.args[0].endswith("/jobs/j") for c in client.get.await_args_list))

    async def test_opportunity_query_uses_the_same_gateway_and_repeated_ids(self):
        sample, client = load_sample()
        opportunities = [
            {"id": "one", "crmScore": {"score": 50}, "fields": [
                {"id": "opportunity.amount", "value": 20, "trendHistory": [
                    {"oldValue": {"amount": 10}, "newValue": {"amount": 20}},
                ]},
                {"id": "opportunity.stage", "value": "review"},
            ]},
            {"id": "two", "fields": []},
        ]
        client.get.return_value = response(opportunities)
        result, = await sample.call_tool("get_deal_risk", {"opp_ids": ["one", "two"]})
        client.get.assert_awaited_once_with(
            "https://api.clari.com/v4/opportunity", headers=sample.auth_headers(),
            params=[("oppId", "one"), ("oppId", "two")],
        )
        self.assertEqual(ast.literal_eval(result.text)["opportunities"], opportunities)

    async def test_unknown_responses_do_not_look_like_empty_or_unbounded_results(self):
        sample, client = load_sample()
        for bad in [
            {}, {"items": {}}, {"items": [{}]}, {"items": [None]},
            {"items": [], "nextLink": 3}, {"activities": []},
        ]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                client.get.return_value = response(bad)
                await sample.call_tool("get_pipeline_changes", WINDOW)
        client.post.return_value = response({"jobId": "j"})
        for bad in [{"unexpected": []}, {"entries": None}, {"entries": [0]}]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                client.get.side_effect = [response({"status": "DONE"}), response(bad)]
                await sample.call_tool("get_forecast", {"forecast_id": "id"})


if __name__ == "__main__":
    unittest.main()
