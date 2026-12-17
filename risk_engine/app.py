"""AWS Lambda entry point for the WinterSafe Risk Engine.

Routes (mapped to API Gateway style events in template.yaml):
    GET  /api/health          -> service and model metadata
    GET  /api/thresholds      -> documented thresholds and assumptions
    POST /api/analyze-risk    -> transparent weather-safety risk analysis
    OPTIONS (same paths)      -> CORS preflight

The handler returns structured JSON envelopes:
    success: {"ok": true,  "data": ..., "request_id": "..."}
    error:   {"ok": false, "error": {"code": ..., "message": ..., "details": [...]}, "request_id": "..."}

No external network calls and no AWS SDK calls are made inside the handler.
"""

from __future__ import annotations

import base64
import binascii
import json
import logging
import os
import time
import uuid
from datetime import datetime, timezone
from typing import Any

# Lambda loads this file as a top-level module (CodeUri: risk_engine/, Handler:
# app.lambda_handler), while tests and tooling import it as the `risk_engine`
# package. Support both import styles without duplicating the source tree.
if __package__:
    from .engine import InsufficientDataError, analyze_weather
    from .thresholds import (
        DISCLAIMER,
        ENGINE_NAME,
        ENGINE_VERSION,
        METHOD,
        THRESHOLDS_VERSION,
        USES_AI_MODEL,
        public_metadata,
    )
    from .validation import (
        MAX_BODY_BYTES,
        ValidationError,
        parse_request_body,
        validate_weather_payload,
    )
else:  # pragma: no cover - exercised by `sam local invoke` and in AWS Lambda
    from engine import InsufficientDataError, analyze_weather  # type: ignore[no-redef]
    from thresholds import (  # type: ignore[no-redef]
        DISCLAIMER,
        ENGINE_NAME,
        ENGINE_VERSION,
        METHOD,
        THRESHOLDS_VERSION,
        USES_AI_MODEL,
        public_metadata,
    )
    from validation import (  # type: ignore[no-redef]
        MAX_BODY_BYTES,
        ValidationError,
        parse_request_body,
        validate_weather_payload,
    )

logger = logging.getLogger("wintersafe.risk_engine")
logger.setLevel(logging.INFO)

SERVICE_NAME = "wintersafe-risk-engine"
ROUTES = [
    {"method": "GET", "path": "/api/health", "description": "Service health and engine metadata"},
    {"method": "GET", "path": "/api/thresholds", "description": "Transparent thresholds, assumptions and disclaimer"},
    {"method": "POST", "path": "/api/analyze-risk", "description": "Rule-based weather-safety risk analysis"},
    {"method": "OPTIONS", "path": "/api/*", "description": "CORS preflight"},
]
SUPPORTED_METHODS = {
    "/api/health": ("GET", "OPTIONS"),
    "/api/thresholds": ("GET", "OPTIONS"),
    "/api/analyze-risk": ("POST", "OPTIONS"),
}


class ApiError(Exception):
    """Internal helper carrying an HTTP status and machine-readable error code."""

    def __init__(self, status: int, code: str, message: str, details: list[dict[str, Any]] | None = None):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message
        self.details = details or []


def _lower_headers(event: dict) -> dict[str, str]:
    raw = event.get("headers") if isinstance(event, dict) else None
    if not isinstance(raw, dict):
        return {}
    result: dict[str, str] = {}
    for key, value in raw.items():
        if isinstance(key, str) and value is not None:
            result[key.lower()] = str(value)
    return result


def _method(event: dict) -> str:
    method = event.get("httpMethod")
    if not method:
        request_context = event.get("requestContext")
        if isinstance(request_context, dict):
            http = request_context.get("http")
            if isinstance(http, dict):
                method = http.get("method")
    return str(method or "GET").upper()


def _path(event: dict) -> str:
    raw = event.get("path") or event.get("rawPath") or "/"
    path = str(raw)
    if len(path) > 1:
        path = path.rstrip("/")
    return path or "/"


def _request_id(event: dict, context: Any = None) -> str:
    request_context = event.get("requestContext") if isinstance(event, dict) else None
    if isinstance(request_context, dict) and request_context.get("requestId"):
        return str(request_context["requestId"])
    if context is not None and getattr(context, "aws_request_id", None):
        return str(context.aws_request_id)
    return str(uuid.uuid4())


def _allowed_origin(event: dict, *, preflight: bool = False) -> str | None:
    configured = os.environ.get("ALLOWED_ORIGINS", "*").strip() or "*"
    if configured == "*":
        return "*"
    allowed = [origin.strip() for origin in configured.split(",") if origin.strip()]
    request_origin = _lower_headers(event).get("origin")
    if preflight:
        return request_origin if request_origin in allowed else None
    if request_origin and request_origin in allowed:
        return request_origin
    # Non-browser callers (no Origin header) do not need a CORS header.
    return None


def _base_headers(event: dict) -> dict[str, str]:
    headers = {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
    }
    origin = _allowed_origin(event)
    if origin:
        headers["Access-Control-Allow-Origin"] = origin
        if origin != "*":
            headers["Vary"] = "Origin"
    return headers


def _preflight_headers(event: dict) -> dict[str, str]:
    origin = _allowed_origin(event, preflight=True)
    if origin is None:
        return {}
    headers = {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "600",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
    }
    if origin != "*":
        headers["Vary"] = "Origin"
    return headers


def _response(
    status: int,
    payload: dict[str, Any] | None,
    event: dict,
    request_id: str,
    extra_headers: dict[str, str] | None = None,
) -> dict[str, Any]:
    headers = _base_headers(event)
    if extra_headers:
        headers.update(extra_headers)
    body = "" if payload is None else json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
    return {
        "statusCode": status,
        "headers": headers,
        "body": body,
        "isBase64Encoded": False,
    }


def _success(data: Any, event: dict, request_id: str, status: int = 200) -> dict[str, Any]:
    return _response(status, {"ok": True, "data": data, "request_id": request_id}, event, request_id)


def _failure(status: int, code: str, message: str, event: dict, request_id: str, details: list[Any] | None = None, extra_headers: dict[str, str] | None = None) -> dict[str, Any]:
    error: dict[str, Any] = {"code": code, "message": message}
    if details:
        error["details"] = details
    return _response(status, {"ok": False, "error": error, "request_id": request_id}, event, request_id, extra_headers)


def _decode_body(event: dict) -> Any:
    body = event.get("body")
    if event.get("isBase64Encoded") and isinstance(body, str):
        try:
            body = base64.b64decode(body, validate=True).decode("utf-8")
        except (binascii.Error, UnicodeDecodeError) as exc:
            raise ApiError(400, "invalid_encoding", "Request body is not valid base64-encoded UTF-8.") from exc
    if isinstance(body, str) and len(body.encode("utf-8")) > MAX_BODY_BYTES:
        raise ApiError(413, "payload_too_large", f"Request body exceeds the {MAX_BODY_BYTES} byte limit.")
    return body


def _health_data() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": SERVICE_NAME,
        "engine": ENGINE_NAME,
        "version": ENGINE_VERSION,
        "method": METHOD,
        "uses_ai_model": USES_AI_MODEL,
        "thresholds_version": THRESHOLDS_VERSION,
        "environment": os.environ.get("WINTERSAFE_ENV", "local-sam"),
        "sam_local_emulation": os.environ.get("AWS_SAM_LOCAL", "").strip().lower() == "true",
        "runtime": "AWS Lambda Python 3.14 handler",
        "time_utc": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "routes": ROUTES,
        "disclaimer": DISCLAIMER,
    }


def _thresholds_data() -> dict[str, Any]:
    meta = public_metadata()
    meta["service"] = SERVICE_NAME
    meta["environment"] = os.environ.get("WINTERSAFE_ENV", "local-sam")
    return meta


def _handle_analyze(event: dict, request_id: str) -> dict[str, Any]:
    headers = _lower_headers(event)
    content_type = headers.get("content-type", "").split(";")[0].strip().lower()
    if content_type and content_type != "application/json":
        raise ApiError(415, "unsupported_media_type", "Content-Type must be application/json.")

    raw_body = _decode_body(event)
    try:
        payload = parse_request_body(raw_body)
        validated = validate_weather_payload(payload)
    except ValidationError as exc:
        raise ApiError(400, "validation_error", exc.message, details=exc.details) from exc

    try:
        analysis = analyze_weather(validated)
    except InsufficientDataError as exc:
        raise ApiError(422, "insufficient_weather_data", str(exc)) from exc

    return _success(analysis, event, request_id)


def lambda_handler(event: Any, context: Any = None) -> dict[str, Any]:
    """AWS Lambda handler compatible with API Gateway REST (v1) proxy events."""
    started = time.perf_counter()
    if not isinstance(event, dict):
        safe_event: dict[str, Any] = {}
        request_id = str(uuid.uuid4())
        return _failure(400, "invalid_event", "Event must be an API Gateway proxy object.", safe_event, request_id)
    event = event or {}
    request_id = _request_id(event, context)
    method = _method(event)
    path = _path(event)
    status = 500
    try:
        if method == "OPTIONS":
            if path not in SUPPORTED_METHODS and path not in ("/api", "/api/"):
                status = 404
                return _failure(404, "not_found", f"No API route exists for {path}.", event, request_id)
            if _allowed_origin(event, preflight=True) is None:
                status = 403
                return _failure(403, "origin_not_allowed", "This origin is not allowed to call the API.", event, request_id)
            status = 204
            return {
                "statusCode": 204,
                "headers": _preflight_headers(event),
                "body": "",
                "isBase64Encoded": False,
            }

        if path not in SUPPORTED_METHODS:
            status = 404
            return _failure(404, "not_found", f"No API route exists for {path}.", event, request_id)

        allowed = SUPPORTED_METHODS[path]
        if method not in allowed:
            status = 405
            return _failure(
                405,
                "method_not_allowed",
                f"{method} is not allowed for {path}. Use {', '.join(m for m in allowed if m != 'OPTIONS')}.",
                event,
                request_id,
                extra_headers={"Allow": ", ".join(m for m in allowed if m != "OPTIONS")},
            )

        if path == "/api/health":
            status = 200
            return _success(_health_data(), event, request_id)
        if path == "/api/thresholds":
            status = 200
            return _success(_thresholds_data(), event, request_id)
        if path == "/api/analyze-risk":
            response = _handle_analyze(event, request_id)
            status = int(response["statusCode"])
            return response

        status = 404
        return _failure(404, "not_found", f"No API route exists for {path}.", event, request_id)
    except ApiError as exc:
        status = exc.status
        return _failure(exc.status, exc.code, exc.message, event, request_id, details=exc.details)
    except Exception:  # noqa: BLE001 - defensive API boundary, details stay in logs
        logger.exception("Unhandled error while processing %s %s (request_id=%s)", method, path, request_id)
        status = 500
        return _failure(
            500,
            "internal_error",
            "The risk engine could not complete the request. Please retry.",
            event,
            request_id,
        )
    finally:
        duration_ms = round((time.perf_counter() - started) * 1000.0, 2)
        logger.info(
            json.dumps(
                {
                    "level": "INFO",
                    "service": SERVICE_NAME,
                    "route": path,
                    "method": method,
                    "status": status,
                    "duration_ms": duration_ms,
                    "request_id": request_id,
                    "engine_version": ENGINE_VERSION,
                },
                separators=(",", ":"),
            )
        )


# Alias used by some local invocation helpers.
handler = lambda_handler
