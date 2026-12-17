"""Strict input validation for the WinterSafe Risk Engine API.

The browser sends a normalised subset of the Open-Meteo forecast payload. Every
field is optional except `location.name`; numbers are range-checked and arrays
are bounded so bad input cannot crash the engine or bloat the response.
"""

from __future__ import annotations

import json
import math
from typing import Any

MAX_BODY_BYTES = 65_536
MAX_HOURLY_STEPS = 336
MAX_DAILY_STEPS = 16
MAX_STRING_LENGTH = 160

# (minimum, maximum) inclusive numeric ranges, in canonical metric units.
CURRENT_RANGES: dict[str, tuple[float, float]] = {
    "latitude": (-90.0, 90.0),
    "longitude": (-180.0, 180.0),
    "temperature_2m": (-90.0, 60.0),
    "relative_humidity_2m": (0.0, 100.0),
    "apparent_temperature": (-100.0, 70.0),
    "is_day": (0.0, 1.0),
    "precipitation": (0.0, 1000.0),
    "rain": (0.0, 1000.0),
    "showers": (0.0, 1000.0),
    "snowfall": (0.0, 1000.0),
    "weather_code": (0.0, 99.0),
    "cloud_cover": (0.0, 100.0),
    "pressure_msl": (800.0, 1120.0),
    "surface_pressure": (500.0, 1120.0),
    "wind_speed_10m": (0.0, 500.0),
    "wind_direction_10m": (0.0, 360.0),
    "wind_gusts_10m": (0.0, 700.0),
    "visibility": (0.0, 200_000.0),
    "uv_index": (0.0, 30.0),
    "cape": (0.0, 10_000.0),
}

HOURLY_RANGES: dict[str, tuple[float, float]] = {
    "temperature_2m": (-90.0, 60.0),
    "relative_humidity_2m": (0.0, 100.0),
    "apparent_temperature": (-100.0, 70.0),
    "precipitation_probability": (0.0, 100.0),
    "precipitation": (0.0, 1000.0),
    "rain": (0.0, 1000.0),
    "showers": (0.0, 1000.0),
    "snowfall": (0.0, 1000.0),
    "weather_code": (0.0, 99.0),
    "pressure_msl": (800.0, 1120.0),
    "cloud_cover": (0.0, 100.0),
    "visibility": (0.0, 200_000.0),
    "wind_speed_10m": (0.0, 500.0),
    "wind_direction_10m": (0.0, 360.0),
    "wind_gusts_10m": (0.0, 700.0),
    "uv_index": (0.0, 30.0),
    "is_day": (0.0, 1.0),
    "cape": (0.0, 10_000.0),
}

DAILY_RANGES: dict[str, tuple[float, float]] = {
    "weather_code": (0.0, 99.0),
    "temperature_2m_max": (-90.0, 70.0),
    "temperature_2m_min": (-100.0, 60.0),
    "apparent_temperature_max": (-100.0, 80.0),
    "apparent_temperature_min": (-110.0, 60.0),
    "uv_index_max": (0.0, 30.0),
    "precipitation_sum": (0.0, 5000.0),
    "rain_sum": (0.0, 5000.0),
    "showers_sum": (0.0, 5000.0),
    "snowfall_sum": (0.0, 5000.0),
    "precipitation_hours": (0.0, 24.0),
    "precipitation_probability_max": (0.0, 100.0),
    "wind_speed_10m_max": (0.0, 500.0),
    "wind_gusts_10m_max": (0.0, 700.0),
    "wind_direction_10m_dominant": (0.0, 360.0),
}

INTEGER_FIELDS = {"weather_code", "is_day", "relative_humidity_2m"}


class ValidationError(ValueError):
    """Raised when request input does not match the documented schema."""

    def __init__(self, message: str, details: list[dict[str, str]] | None = None):
        super().__init__(message)
        self.message = message
        self.details = details or []


def _is_number(value: Any) -> bool:
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(float(value))
    )


def _check_range(field: str, value: Any, bounds: tuple[float, float]) -> tuple[float | None, str | None]:
    if value is None:
        return None, None
    if not _is_number(value):
        return None, f"{field} must be a finite number or null"
    number = float(value)
    low, high = bounds
    if number < low or number > high:
        return None, f"{field} must be between {low:g} and {high:g}"
    base_field = field.rsplit(".", 1)[-1].split("[", 1)[0]
    if base_field in INTEGER_FIELDS and not number.is_integer():
        return None, f"{field} must be a whole number"
    return number, None


def _clean_string(value: Any, field: str, *, required: bool = False) -> tuple[str | None, str | None]:
    if value is None:
        if required:
            return None, f"{field} is required"
        return None, None
    if not isinstance(value, str):
        return None, f"{field} must be a string"
    cleaned = value.strip()
    if required and not cleaned:
        return None, f"{field} must not be empty"
    if len(cleaned) > MAX_STRING_LENGTH:
        return None, f"{field} must be at most {MAX_STRING_LENGTH} characters"
    return cleaned or None, None


def _clean_number_map(
    raw: Any,
    field_path: str,
    ranges: dict[str, tuple[float, float]],
    errors: list[dict[str, str]],
) -> dict[str, float | None]:
    if raw is None:
        return {}
    if not isinstance(raw, dict):
        errors.append({"field": field_path, "message": "must be an object"})
        return {}
    cleaned: dict[str, float | None] = {}
    for key, bounds in ranges.items():
        if key not in raw:
            continue
        value, error = _check_range(f"{field_path}.{key}", raw[key], bounds)
        if error:
            errors.append({"field": f"{field_path}.{key}", "message": error})
        else:
            cleaned[key] = value
    return cleaned


def _clean_series_map(
    raw: Any,
    field_path: str,
    ranges: dict[str, tuple[float, float]],
    max_steps: int,
    errors: list[dict[str, str]],
    *,
    include_time: bool,
) -> dict[str, list[Any]]:
    if raw is None:
        return {}
    if not isinstance(raw, dict):
        errors.append({"field": field_path, "message": "must be an object"})
        return {}

    cleaned: dict[str, list[Any]] = {}
    expected_length: int | None = None

    if include_time and "time" in raw and raw["time"] is not None:
        times = raw["time"]
        if not isinstance(times, list):
            errors.append({"field": f"{field_path}.time", "message": "must be an array of ISO date/time strings"})
        else:
            if len(times) > max_steps:
                errors.append({"field": f"{field_path}.time", "message": f"must contain at most {max_steps} entries"})
            clean_times: list[str] = []
            for index, value in enumerate(times):
                if not isinstance(value, str) or not value.strip() or len(value) > 40:
                    errors.append({"field": f"{field_path}.time[{index}]", "message": "must be a short ISO date/time string"})
                    clean_times.append("")
                else:
                    clean_times.append(value.strip())
            cleaned["time"] = clean_times
            expected_length = len(clean_times)

    for key, bounds in ranges.items():
        if key not in raw:
            continue
        series = raw[key]
        if series is None:
            continue
        if not isinstance(series, list):
            errors.append({"field": f"{field_path}.{key}", "message": "must be an array of numbers or nulls"})
            continue
        if len(series) > max_steps:
            errors.append({"field": f"{field_path}.{key}", "message": f"must contain at most {max_steps} entries"})
            continue
        if expected_length is not None and len(series) != expected_length:
            errors.append(
                {
                    "field": f"{field_path}.{key}",
                    "message": f"length {len(series)} does not match {field_path}.time length {expected_length}",
                }
            )
            continue
        if expected_length is None and len(series) > 0:
            expected_length = len(series)
        if expected_length is not None and len(series) != expected_length:
            errors.append(
                {
                    "field": f"{field_path}.{key}",
                    "message": f"length {len(series)} does not match the other series ({expected_length})",
                }
            )
            continue
        clean_series: list[float | None] = []
        for index, value in enumerate(series):
            number, error = _check_range(f"{field_path}.{key}[{index}]", value, bounds)
            if error:
                errors.append({"field": f"{field_path}.{key}[{index}]", "message": error})
                clean_series.append(None)
            else:
                clean_series.append(number)
        cleaned[key] = clean_series

    return cleaned


def parse_request_body(raw_body: Any) -> dict:
    """Decode and parse the JSON body, rejecting oversized or malformed input."""
    if raw_body is None:
        raise ValidationError("Request body is required.")
    if isinstance(raw_body, (dict, list)):
        raise ValidationError("Request body must be a JSON string.")
    if not isinstance(raw_body, str):
        raise ValidationError("Request body must be a JSON string.")
    if len(raw_body.encode("utf-8")) > MAX_BODY_BYTES:
        raise ValidationError(f"Request body exceeds the {MAX_BODY_BYTES} byte limit.")
    if not raw_body.strip():
        raise ValidationError("Request body is empty.")
    try:
        payload = json.loads(raw_body)
    except (json.JSONDecodeError, ValueError) as exc:
        raise ValidationError("Request body is not valid JSON.") from exc
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")
    return payload


def validate_weather_payload(payload: dict) -> dict:
    """Validate and normalise a risk-analysis request.

    Returns a dict with `location`, `current`, `hourly` and `daily`. Raises
    ValidationError with a list of field errors when anything is invalid.
    """
    errors: list[dict[str, str]] = []
    if not isinstance(payload, dict):
        raise ValidationError("Request payload must be a JSON object.")

    location_raw = payload.get("location")
    location: dict[str, Any] = {}
    if not isinstance(location_raw, dict):
        errors.append({"field": "location", "message": "is required and must be an object"})
    else:
        name, error = _clean_string(location_raw.get("name"), "location.name", required=True)
        if error:
            errors.append({"field": "location.name", "message": error})
        location["name"] = name
        for key in ("country", "admin1", "timezone"):
            value, error = _clean_string(location_raw.get(key), f"location.{key}")
            if error:
                errors.append({"field": f"location.{key}", "message": error})
            location[key] = value
        for key, bounds in (("latitude", (-90.0, 90.0)), ("longitude", (-180.0, 180.0))):
            if key in location_raw:
                value, error = _check_range(f"location.{key}", location_raw.get(key), bounds)
                if error:
                    errors.append({"field": f"location.{key}", "message": error})
                location[key] = value

    current = _clean_number_map(payload.get("current"), "current", CURRENT_RANGES, errors)
    hourly = _clean_series_map(payload.get("hourly"), "hourly", HOURLY_RANGES, MAX_HOURLY_STEPS, errors, include_time=True)
    daily = _clean_series_map(payload.get("daily"), "daily", DAILY_RANGES, MAX_DAILY_STEPS, errors, include_time=True)

    if errors:
        raise ValidationError("Validation failed.", details=errors[:25])

    return {"location": location, "current": current, "hourly": hourly, "daily": daily}
