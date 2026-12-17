"""API-contract tests for the WinterSafe Risk Engine Lambda handler.

All weather payloads are synthetic fixtures; no live API or AWS deployment is used.
"""

from __future__ import annotations

import base64
import copy
import json

import pytest

from risk_engine import app as risk_app
from risk_engine.sample_payloads import synthetic_winter_storm_payload

REQUEST_ID = "test-request-123"


def make_event(
    method: str = "GET",
    path: str = "/api/health",
    body=None,
    *,
    headers: dict | None = None,
    base64_body: bool = False,
) -> dict:
    if isinstance(body, (dict, list)):
        body = json.dumps(body)
    if base64_body and isinstance(body, str):
        body = base64.b64encode(body.encode("utf-8")).decode("ascii")
    return {
        "resource": path,
        "path": path,
        "httpMethod": method,
        "headers": headers or {},
        "queryStringParameters": None,
        "body": body,
        "isBase64Encoded": base64_body,
        "requestContext": {
            "requestId": REQUEST_ID,
            "stage": "Prod",
            "httpMethod": method,
            "identity": {"sourceIp": "127.0.0.1"},
        },
    }


def parse(response: dict) -> dict:
    return json.loads(response["body"])


def post_risk(payload, *, headers=None) -> dict:
    return risk_app.lambda_handler(
        make_event("POST", "/api/analyze-risk", payload, headers=headers or {"Content-Type": "application/json"}),
        None,
    )


# ---------------------------------------------------------------------------
# Health and thresholds
# ---------------------------------------------------------------------------


def test_health_returns_structured_metadata_without_cloud_or_ai_claims():
    response = risk_app.lambda_handler(make_event("GET", "/api/health"), None)
    data = parse(response)

    assert response["statusCode"] == 200
    assert response["headers"]["Content-Type"] == "application/json; charset=utf-8"
    assert response["headers"]["Cache-Control"] == "no-store"
    assert response["headers"]["X-Content-Type-Options"] == "nosniff"
    assert response["headers"]["Access-Control-Allow-Origin"] == "*"
    assert data["ok"] is True
    assert data["request_id"] == REQUEST_ID
    health = data["data"]
    assert health["status"] == "ok"
    assert health["service"] == "wintersafe-risk-engine"
    assert health["method"] == "transparent-rule-based"
    assert health["uses_ai_model"] is False
    assert health["version"] == "1.0.0"
    assert health["thresholds_version"] == "2026.12"
    assert health["environment"] == "local-sam"
    assert health["routes"]
    assert "not an official government weather warning service" in health["disclaimer"]
    assert "deployed" not in json.dumps(data).lower()


def test_health_reports_sam_local_environment_when_flag_present(monkeypatch):
    monkeypatch.setenv("AWS_SAM_LOCAL", "true")
    monkeypatch.setenv("WINTERSAFE_ENV", "local-sam")
    health = parse(risk_app.lambda_handler(make_event("GET", "/api/health"), None))["data"]
    assert health["sam_local_emulation"] is True
    assert health["environment"] == "local-sam"


def test_thresholds_exposes_all_hazards_levels_and_assumptions():
    response = risk_app.lambda_handler(make_event("GET", "/api/thresholds"), None)
    data = parse(response)
    assert response["statusCode"] == 200
    thresholds = data["data"]
    assert thresholds["uses_ai_model"] is False
    assert [h["id"] for h in thresholds["hazards"]] == [
        "temperature_swing",
        "extreme_cold",
        "extreme_heat",
        "heavy_rain",
        "wind",
        "thunderstorm",
        "snowfall",
        "flood_runoff",
    ]
    assert [level["id"] for level in thresholds["levels"]] == ["low", "moderate", "high", "severe"]
    for hazard in thresholds["hazards"]:
        assert hazard["summary"]
        assert hazard["window"]
        assert hazard["tiers"]
        for tier in hazard["tiers"]:
            assert tier["level"] in ("low", "moderate", "high", "severe")
            assert tier["rule"]
    assert len(thresholds["assumptions"]) >= 4
    assert any("not a flood warning" in h["summary"].lower() for h in thresholds["hazards"] if h["id"] == "flood_runoff")


# ---------------------------------------------------------------------------
# Risk analysis endpoint
# ---------------------------------------------------------------------------


def test_analyze_risk_valid_payload_returns_assessment_and_request_id():
    payload = synthetic_winter_storm_payload()
    response = post_risk(payload)
    data = parse(response)

    assert response["statusCode"] == 200
    assert data["ok"] is True
    assert data["request_id"] == REQUEST_ID
    assessment = data["data"]
    assert assessment["overall"]["level"] == "high"
    assert assessment["overall"]["primary_hazard"] == "snowfall"
    assert assessment["location"]["name"] == "Fixture City (synthetic)"
    assert len(assessment["hazards"]) == 8
    assert assessment["engine"]["uses_ai_model"] is False
    assert "not an official government weather warning service" in assessment["disclaimer"]


def test_analyze_risk_accepts_absent_content_type_for_direct_invocation():
    response = risk_app.lambda_handler(make_event("POST", "/api/analyze-risk", synthetic_winter_storm_payload()), None)
    assert response["statusCode"] == 200


def test_analyze_risk_rejects_non_json_content_type_with_415():
    response = post_risk(synthetic_winter_storm_payload(), headers={"Content-Type": "text/plain"})
    data = parse(response)
    assert response["statusCode"] == 415
    assert data["ok"] is False
    assert data["error"]["code"] == "unsupported_media_type"


def test_analyze_risk_accepts_base64_encoded_body():
    event = make_event(
        "POST",
        "/api/analyze-risk",
        synthetic_winter_storm_payload(),
        headers={"content-type": "application/json; charset=utf-8"},
        base64_body=True,
    )
    response = risk_app.lambda_handler(event, None)
    assert response["statusCode"] == 200


def test_analyze_risk_rejects_invalid_base64():
    event = make_event("POST", "/api/analyze-risk", {})
    event["body"] = "not-valid-base64!!!"
    event["isBase64Encoded"] = True
    response = risk_app.lambda_handler(event, None)
    assert response["statusCode"] == 400
    assert parse(response)["error"]["code"] == "invalid_encoding"


@pytest.mark.parametrize("raw_body", [None, "", "   "])
def test_analyze_risk_rejects_missing_or_empty_body(raw_body):
    response = risk_app.lambda_handler(
        make_event("POST", "/api/analyze-risk", raw_body, headers={"Content-Type": "application/json"}),
        None,
    )
    data = parse(response)
    assert response["statusCode"] == 400
    assert data["error"]["code"] == "validation_error"


def test_analyze_risk_rejects_invalid_json():
    response = risk_app.lambda_handler(
        make_event("POST", "/api/analyze-risk", "{not json", headers={"Content-Type": "application/json"}),
        None,
    )
    data = parse(response)
    assert response["statusCode"] == 400
    assert data["error"]["message"] == "Request body is not valid JSON."


def test_analyze_risk_rejects_json_array_body():
    response = post_risk([1, 2, 3])
    data = parse(response)
    assert response["statusCode"] == 400
    assert data["error"]["message"] == "Request body must be a JSON object."


def test_analyze_risk_rejects_oversized_payload_with_413():
    huge = json.dumps({"location": {"name": "A" * 70000}})
    response = risk_app.lambda_handler(
        make_event("POST", "/api/analyze-risk", huge, headers={"Content-Type": "application/json"}),
        None,
    )
    data = parse(response)
    assert response["statusCode"] == 413
    assert data["error"]["code"] == "payload_too_large"


def test_analyze_risk_rejects_missing_location_with_field_details():
    response = post_risk({"current": {"temperature_2m": 5.0}})
    data = parse(response)
    assert response["statusCode"] == 400
    assert data["error"]["code"] == "validation_error"
    assert data["error"]["details"] == [{"field": "location", "message": "is required and must be an object"}]


def test_analyze_risk_rejects_blank_location_name():
    response = post_risk({"location": {"name": "   "}, "current": {"temperature_2m": 5.0}})
    data = parse(response)
    assert response["statusCode"] == 400
    assert data["error"]["details"][0]["field"] == "location.name"


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("temperature_2m", 999),
        ("relative_humidity_2m", 150),
        ("wind_speed_10m", -5),
        ("weather_code", 3.5),
        ("weather_code", "rain"),
        ("pressure_msl", True),
        ("visibility", float("inf")),
        ("wind_direction_10m", 400),
    ],
)
def test_analyze_risk_rejects_bad_current_values(field, value):
    payload = synthetic_winter_storm_payload()
    payload["current"][field] = value
    # JSON does not support Infinity; encode as a string that fails type validation.
    if isinstance(value, float) and value == float("inf"):
        payload["current"][field] = "Infinity"
    response = risk_app.lambda_handler(
        make_event("POST", "/api/analyze-risk", json.dumps(payload), headers={"Content-Type": "application/json"}),
        None,
    )
    data = parse(response)
    assert response["statusCode"] == 400
    assert any(detail["field"] == f"current.{field}" for detail in data["error"]["details"])


def test_analyze_risk_rejects_mismatched_hourly_array_lengths():
    payload = synthetic_winter_storm_payload()
    payload["hourly"]["precipitation"] = payload["hourly"]["precipitation"][:-1]
    response = post_risk(payload)
    data = parse(response)
    assert response["statusCode"] == 400
    assert any("does not match hourly.time" in detail["message"] for detail in data["error"]["details"])


def test_analyze_risk_rejects_too_many_hourly_steps():
    payload = synthetic_winter_storm_payload()
    payload["hourly"]["time"] = payload["hourly"]["time"] * 3
    response = post_risk(payload)
    data = parse(response)
    assert response["statusCode"] == 400
    assert any("at most 336 entries" in detail["message"] for detail in data["error"]["details"])


def test_analyze_risk_returns_422_for_valid_but_unassessable_payload():
    response = post_risk({"location": {"name": "Empty Fields City"}})
    data = parse(response)
    assert response["statusCode"] == 422
    assert data["error"]["code"] == "insufficient_weather_data"
    assert "No weather hazard could be assessed" in data["error"]["message"]


def test_analyze_risk_does_not_leak_internal_exception_details(monkeypatch):
    def boom(_payload):
        raise RuntimeError("secret internal stack detail")

    monkeypatch.setattr(risk_app, "analyze_weather", boom)
    response = post_risk(synthetic_winter_storm_payload())
    data = parse(response)
    assert response["statusCode"] == 500
    assert data["error"]["code"] == "internal_error"
    assert "secret internal stack detail" not in response["body"]
    assert "retry" in data["error"]["message"].lower()


# ---------------------------------------------------------------------------
# Routing, CORS and HTTP semantics
# ---------------------------------------------------------------------------


def test_unknown_route_returns_404_envelope():
    response = risk_app.lambda_handler(make_event("GET", "/api/unknown"), None)
    data = parse(response)
    assert response["statusCode"] == 404
    assert data["error"]["code"] == "not_found"


@pytest.mark.parametrize(
    ("method", "path", "expected_allow"),
    [
        ("POST", "/api/health", "GET"),
        ("GET", "/api/analyze-risk", "POST"),
        ("DELETE", "/api/thresholds", "GET"),
    ],
)
def test_wrong_method_returns_405_with_allow_header(method, path, expected_allow):
    response = risk_app.lambda_handler(make_event(method, path), None)
    data = parse(response)
    assert response["statusCode"] == 405
    assert data["error"]["code"] == "method_not_allowed"
    assert response["headers"]["Allow"] == expected_allow


@pytest.mark.parametrize("path", ["/api/health", "/api/thresholds", "/api/analyze-risk"])
def test_options_preflight_returns_204_with_cors_headers(path):
    response = risk_app.lambda_handler(make_event("OPTIONS", path, headers={"Origin": "http://localhost:5173"}), None)
    assert response["statusCode"] == 204
    assert response["body"] == ""
    assert response["headers"]["Access-Control-Allow-Origin"] == "*"
    assert response["headers"]["Access-Control-Allow-Methods"] == "GET, POST, OPTIONS"
    assert response["headers"]["Access-Control-Allow-Headers"] == "Content-Type"
    assert response["headers"]["Access-Control-Max-Age"] == "600"


def test_cors_allowlist_reflects_allowed_origin_and_rejects_other_preflight(monkeypatch):
    monkeypatch.setenv("ALLOWED_ORIGINS", "http://localhost:5173, https://example.org")

    allowed = risk_app.lambda_handler(
        make_event("OPTIONS", "/api/health", headers={"Origin": "http://localhost:5173"}), None
    )
    assert allowed["statusCode"] == 204
    assert allowed["headers"]["Access-Control-Allow-Origin"] == "http://localhost:5173"
    assert allowed["headers"]["Vary"] == "Origin"

    rejected = risk_app.lambda_handler(
        make_event("OPTIONS", "/api/health", headers={"Origin": "https://evil.example"}), None
    )
    assert rejected["statusCode"] == 403
    assert parse(rejected)["error"]["code"] == "origin_not_allowed"

    actual_allowed = risk_app.lambda_handler(
        make_event("GET", "/api/health", headers={"Origin": "https://example.org"}), None
    )
    assert actual_allowed["headers"]["Access-Control-Allow-Origin"] == "https://example.org"

    actual_other = risk_app.lambda_handler(
        make_event("GET", "/api/health", headers={"Origin": "https://evil.example"}), None
    )
    assert actual_other["statusCode"] == 200
    assert "Access-Control-Allow-Origin" not in actual_other["headers"]


def test_trailing_slash_is_normalised():
    response = risk_app.lambda_handler(make_event("GET", "/api/health/"), None)
    assert response["statusCode"] == 200


def test_options_for_unknown_route_returns_404():
    response = risk_app.lambda_handler(make_event("OPTIONS", "/api/nope"), None)
    assert response["statusCode"] == 404


def test_handler_generates_request_id_when_not_supplied():
    event = make_event("GET", "/api/health")
    event["requestContext"].pop("requestId")
    response = risk_app.lambda_handler(event, None)
    data = parse(response)
    assert data["ok"] is True
    assert isinstance(data["request_id"], str) and len(data["request_id"]) >= 32


def test_handler_handles_non_dict_event_without_crashing():
    response = risk_app.lambda_handler("not-an-event", None)
    assert response["statusCode"] == 400
    assert parse(response)["error"]["code"] == "invalid_event"


def test_handler_alias_and_http_api_v2_style_event():
    event = {
        "rawPath": "/api/health",
        "requestContext": {"requestId": "v2-request", "http": {"method": "GET"}},
        "headers": {},
    }
    response = risk_app.handler(event, None)
    assert response["statusCode"] == 200
    assert parse(response)["request_id"] == "v2-request"


def test_payload_is_not_mutated_by_handler():
    payload = synthetic_winter_storm_payload()
    original = copy.deepcopy(payload)
    post_risk(payload)
    assert payload == original
