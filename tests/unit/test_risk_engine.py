"""Unit tests for the transparent WinterSafe risk engine.

All weather payloads in this file are synthetic test fixtures, not live data.
"""

from __future__ import annotations

import copy

import pytest

from risk_engine.engine import InsufficientDataError, analyze_weather
from risk_engine.sample_payloads import quiet_summer_payload, synthetic_winter_storm_payload
from risk_engine.thresholds import HAZARD_ORDER
from risk_engine.validation import validate_weather_payload


def run_engine(payload: dict) -> dict:
    return analyze_weather(validate_weather_payload(payload))


def hazard(assessment: dict, hazard_id: str) -> dict:
    return next(h for h in assessment["hazards"] if h["id"] == hazard_id)


def payload_with(**sections) -> dict:
    payload = {"location": {"name": "Synthetic Test City", "country": "Testland", "timezone": "UTC"}}
    payload.update(sections)
    return payload


def repeating(value: float, length: int = 72) -> list[float]:
    return [value] * length


# ---------------------------------------------------------------------------
# End-to-end fixture scenarios
# ---------------------------------------------------------------------------


def test_synthetic_winter_storm_identifies_elevated_multi_hazard_risk():
    result = run_engine(synthetic_winter_storm_payload())

    assert result["overall"]["level"] == "high"
    assert result["overall"]["primary_hazard"] == "snowfall"
    assert result["overall"]["assessed_hazards"] == 8
    assert result["overall"]["not_assessed_hazards"] == []
    assert result["overall"]["hazard_counts"] == {"low": 2, "moderate": 5, "high": 1, "severe": 0}
    assert "high" in result["summary"].lower()
    assert "Snow & ice" in result["summary"]

    levels = {h["id"]: h["level"] for h in result["hazards"]}
    assert levels["snowfall"] == "high"
    assert levels["extreme_cold"] == "moderate"
    assert levels["temperature_swing"] == "moderate"
    assert levels["heavy_rain"] == "moderate"
    assert levels["flood_runoff"] == "moderate"
    assert levels["thunderstorm"] == "low"
    assert levels["extreme_heat"] == "low"

    snow = hazard(result, "snowfall")
    assert "freezing precipitation" in snow["explanation"].lower()
    assert snow["metrics"]["freezing_precip_codes"] == [66]
    assert snow["recommendations"] and snow["checklist"] and snow["emergency"]

    assert len(result["priority_actions"]) == 5
    checklist_ids = [item["id"] for item in result["checklist"]]
    assert len(checklist_ids) == len(set(checklist_ids))
    assert len(result["checklist"]) <= 14
    assert result["checklist"][0]["hazard"] == "general"
    assert result["emergency_guidance"][0].startswith("If you or someone else is in immediate danger")
    assert "snowfall" in {item["hazard"] for item in result["checklist"]}

    assert result["engine"]["uses_ai_model"] is False
    assert result["engine"]["method"] == "transparent-rule-based"
    assert result["engine"]["generated_at_utc"].endswith("Z")
    assert "not an official government weather warning service" in result["disclaimer"]
    assert result["data_gaps"] == []


def test_quiet_summer_fixture_is_low_risk_with_general_checklist_only():
    result = run_engine(quiet_summer_payload())

    assert result["overall"]["level"] == "low"
    assert result["overall"]["label"] == "Low"
    assert result["overall"]["hazard_counts"] == {"low": 8, "moderate": 0, "high": 0, "severe": 0}
    assert all(h["level"] == "low" for h in result["hazards"])
    assert all(h["triggered"] is False for h in result["hazards"])
    assert result["summary"].startswith("Overall risk is low")
    assert "no elevated weather-safety hazard is indicated" in result["summary"]
    assert len(result["priority_actions"]) == 2
    assert "No elevated hazard is indicated" in result["priority_actions"][0]
    assert len(result["checklist"]) == 2
    assert all(item["hazard"] == "general" for item in result["checklist"])
    assert len(result["emergency_guidance"]) == 2


def test_overall_risk_is_highest_hazard_not_an_average():
    payload = payload_with(
        current={
            "apparent_temperature": 10.0,
            "wind_gusts_10m": 95.0,
            "wind_speed_10m": 20.0,
            "weather_code": 1,
        },
    )
    result = run_engine(payload)

    assert hazard(result, "wind")["level"] == "high"
    assert hazard(result, "extreme_cold")["level"] == "low"
    assert result["overall"]["level"] == "high"
    assert result["overall"]["score"] == hazard(result, "wind")["score"]
    assert result["overall"]["primary_hazard"] == "wind"
    assert "Damaging wind" in result["summary"]


@pytest.mark.parametrize(
    ("current", "expected_levels"),
    [
        ({"weather_code": 1}, {"thunderstorm": "low"}),
    ],
)
def test_current_only_payload_marks_unassessed_hazards_as_gaps(current, expected_levels):
    result = run_engine(payload_with(current=current))
    gaps = {gap["hazard"] for gap in result["data_gaps"]}
    for hazard_id in HAZARD_ORDER:
        entry = hazard(result, hazard_id)
        if entry["assessed"]:
            assert entry["explanation"]
            assert isinstance(entry["score"], int)
        else:
            assert entry["level"] is None
            assert entry["score"] is None
            assert entry["headline"] == "Not enough data"
            assert hazard_id in gaps
            assert entry["explanation"]
    for hazard_id, level in expected_levels.items():
        assert hazard(result, hazard_id)["level"] == level


def test_empty_weather_fields_raise_insufficient_data_error():
    with pytest.raises(InsufficientDataError):
        run_engine(payload_with())


# ---------------------------------------------------------------------------
# Hazard boundary tests
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("feels_like", "expected_level", "expected_triggered"),
    [
        (-30.0, "severe", True),
        (-25.0, "severe", True),
        (-24.9, "high", True),
        (-15.0, "high", True),
        (-14.9, "moderate", True),
        (-5.0, "moderate", True),
        (-4.9, "low", True),
        (2.0, "low", True),
        (2.1, "low", False),
    ],
)
def test_extreme_cold_threshold_boundaries(feels_like, expected_level, expected_triggered):
    result = run_engine(payload_with(current={"apparent_temperature": feels_like}))
    cold = hazard(result, "extreme_cold")
    assert cold["assessed"] is True
    assert cold["level"] == expected_level
    assert cold["triggered"] is expected_triggered
    assert cold["metrics"]["min_feels_like_c"] == feels_like


@pytest.mark.parametrize(
    ("feels_like", "expected_level", "expected_triggered"),
    [
        (45.0, "severe", True),
        (41.0, "severe", True),
        (40.9, "high", True),
        (35.0, "high", True),
        (34.9, "moderate", True),
        (30.0, "moderate", True),
        (29.9, "low", True),
        (27.0, "low", True),
        (26.9, "low", False),
    ],
)
def test_extreme_heat_threshold_boundaries(feels_like, expected_level, expected_triggered):
    result = run_engine(payload_with(current={"apparent_temperature": feels_like}))
    heat = hazard(result, "extreme_heat")
    assert heat["level"] == expected_level
    assert heat["triggered"] is expected_triggered
    assert heat["metrics"]["max_feels_like_c"] == feels_like


def test_extreme_cold_prefers_apparent_temperature_over_air_temperature():
    result = run_engine(payload_with(current={"temperature_2m": 5.0, "apparent_temperature": -20.0}))
    cold = hazard(result, "extreme_cold")
    assert cold["level"] == "high"
    assert cold["metrics"]["min_feels_like_c"] == -20.0


def test_extreme_cold_falls_back_to_air_temperature():
    result = run_engine(payload_with(current={"temperature_2m": -16.0}))
    cold = hazard(result, "extreme_cold")
    assert cold["level"] == "high"
    assert cold["metrics"]["min_feels_like_c"] == -16.0


@pytest.mark.parametrize(
    ("peak_hourly", "expected_level", "expected_triggered"),
    [
        (20.0, "severe", True),
        (19.9, "high", True),
        (10.0, "high", True),
        (9.9, "moderate", True),
        (5.0, "moderate", True),
        (4.9, "low", True),
        (1.0, "low", True),
        (0.9, "low", False),
    ],
)
def test_heavy_rain_hourly_thresholds(peak_hourly, expected_level, expected_triggered):
    rain = repeating(0.0)
    rain[3] = peak_hourly
    result = run_engine(payload_with(hourly={"precipitation": rain}))
    heavy_rain = hazard(result, "heavy_rain")
    assert heavy_rain["level"] == expected_level
    assert heavy_rain["triggered"] is expected_triggered
    assert heavy_rain["metrics"]["max_1h_mm"] == peak_hourly


@pytest.mark.parametrize(
    ("daily_total", "expected_level"),
    [(120.0, "severe"), (119.0, "high"), (60.0, "high"), (59.0, "moderate"), (25.0, "moderate"), (24.0, "low"), (5.0, "low")],
)
def test_heavy_rain_rolling_24h_thresholds(daily_total, expected_level):
    per_hour = daily_total / 24.0
    rain = repeating(0.0)
    for index in range(24):
        rain[index] = per_hour
    result = run_engine(payload_with(hourly={"precipitation": rain}))
    heavy_rain = hazard(result, "heavy_rain")
    assert heavy_rain["level"] == expected_level
    assert heavy_rain["metrics"]["max_24h_mm"] == pytest.approx(daily_total, abs=0.05)


@pytest.mark.parametrize(
    ("gust", "expected_level", "expected_triggered"),
    [
        (118.0, "severe", True),
        (117.9, "high", True),
        (90.0, "high", True),
        (89.9, "moderate", True),
        (63.0, "moderate", True),
        (62.9, "low", True),
        (40.0, "low", True),
        (39.9, "low", False),
    ],
)
def test_wind_gust_thresholds(gust, expected_level, expected_triggered):
    result = run_engine(payload_with(current={"wind_gusts_10m": gust, "wind_speed_10m": 0.0}))
    wind = hazard(result, "wind")
    assert wind["level"] == expected_level
    assert wind["triggered"] is expected_triggered
    assert wind["metrics"]["max_gust_kmh"] == gust


@pytest.mark.parametrize(
    ("sustained", "expected_level"),
    [(89.0, "severe"), (88.9, "high"), (63.0, "high"), (62.9, "moderate"), (40.0, "moderate"), (39.9, "low"), (25.0, "low"), (24.9, "low")],
)
def test_wind_sustained_thresholds(sustained, expected_level):
    result = run_engine(payload_with(current={"wind_gusts_10m": 0.0, "wind_speed_10m": sustained}))
    assert hazard(result, "wind")["level"] == expected_level


def test_thunderstorm_code_95_is_moderate_and_96_is_high():
    moderate = run_engine(payload_with(current={"weather_code": 95}))
    assert hazard(moderate, "thunderstorm")["level"] == "moderate"
    assert hazard(moderate, "thunderstorm")["metrics"]["thunderstorm_codes"] == [95]

    high = run_engine(payload_with(current={"weather_code": 96}))
    assert hazard(high, "thunderstorm")["level"] == "high"
    assert hazard(high, "thunderstorm")["metrics"]["thunderstorm_codes"] == [96]

    high_hail = run_engine(payload_with(current={"weather_code": 99}))
    assert hazard(high_hail, "thunderstorm")["level"] == "high"


def test_thunderstorm_severe_requires_hail_code_and_wind_or_rain():
    severe = run_engine(payload_with(current={"weather_code": 96, "wind_gusts_10m": 90.0}))
    assert hazard(severe, "thunderstorm")["level"] == "severe"
    assert "not a confirmed ongoing storm" in hazard(severe, "thunderstorm")["explanation"]

    rain = repeating(0.0)
    rain[4] = 20.0
    severe_rain = run_engine(payload_with(current={"weather_code": 99}, hourly={"precipitation": rain}))
    assert hazard(severe_rain, "thunderstorm")["level"] == "severe"


def test_thunderstorm_code_95_escalates_with_gust_rain_or_cape():
    gust = repeating(10.0, 24)
    gust[2] = 75.0
    result_gust = run_engine(payload_with(current={"weather_code": 95}, hourly={"wind_gusts_10m": gust}))
    assert hazard(result_gust, "thunderstorm")["level"] == "high"

    rain = repeating(0.0, 24)
    rain[2] = 15.0
    result_rain = run_engine(payload_with(current={"weather_code": 95}, hourly={"precipitation": rain}))
    assert hazard(result_rain, "thunderstorm")["level"] == "high"

    cape = repeating(100.0, 24)
    cape[5] = 1500.0
    result_cape = run_engine(payload_with(current={"weather_code": 95}, hourly={"cape": cape}))
    assert hazard(result_cape, "thunderstorm")["level"] == "high"


def test_no_thunderstorm_codes_is_low_with_caveat():
    result = run_engine(payload_with(current={"weather_code": 3}))
    storm = hazard(result, "thunderstorm")
    assert storm["assessed"] is True
    assert storm["level"] == "low"
    assert storm["triggered"] is False
    assert "does not guarantee" in storm["explanation"]


@pytest.mark.parametrize(
    ("snow_value", "expected_level", "expected_triggered"),
    [
        (5.0, "severe", True),
        (2.5, "high", True),
        (1.0, "moderate", True),
        (0.5, "low", True),
        (0.1, "low", True),
        (0.05, "low", False),
    ],
)
def test_snowfall_hourly_thresholds(snow_value, expected_level, expected_triggered):
    snow = repeating(0.0)
    snow[2] = snow_value
    result = run_engine(payload_with(hourly={"snowfall": snow, "weather_code": [3] * 72}))
    snowfall = hazard(result, "snowfall")
    assert snowfall["level"] == expected_level
    assert snowfall["triggered"] is expected_triggered
    assert snowfall["metrics"]["max_1h_snowfall_cm"] == snow_value


@pytest.mark.parametrize(
    ("hourly_amount", "expected_level"),
    [(1.25, "severe"), (0.625, "high"), (0.25, "moderate"), (0.021, "low")],
)
def test_snowfall_24h_accumulation_thresholds(hourly_amount, expected_level):
    snow = repeating(0.0)
    for index in range(24):
        snow[index] = hourly_amount
    result = run_engine(payload_with(hourly={"snowfall": snow, "weather_code": [73] * 72}))
    snowfall = hazard(result, "snowfall")
    assert snowfall["level"] == expected_level
    assert snowfall["metrics"]["max_24h_snowfall_cm"] == pytest.approx(hourly_amount * 24, abs=0.05)


def test_freezing_precipitation_raises_low_snow_signal_to_moderate():
    result = run_engine(payload_with(current={"weather_code": 66}, hourly={"snowfall": repeating(0.0)}))
    snowfall = hazard(result, "snowfall")
    assert snowfall["level"] == "moderate"
    assert snowfall["triggered"] is True
    assert snowfall["headline"] == "Freezing precipitation & ice risk"
    assert snowfall["metrics"]["freezing_precip_codes"] == [66]
    assert "raises this hazard to at least moderate" in snowfall["explanation"]
    assert "go-bag" not in " ".join(snowfall["checklist"]).lower()  # not severe guidance
    assert "ice scraper" in " ".join(snowfall["checklist"]).lower()


@pytest.mark.parametrize(
    ("change", "expected_level", "expected_triggered"),
    [(20.0, "severe", True), (14.0, "high", True), (10.0, "moderate", True), (6.0, "low", True), (5.9, "low", False)],
)
def test_temperature_swing_thresholds(change, expected_level, expected_triggered):
    temps = repeating(0.0, 72)
    temps[24] = change
    result = run_engine(payload_with(hourly={"temperature_2m": temps}))
    swing = hazard(result, "temperature_swing")
    assert swing["level"] == expected_level
    assert swing["triggered"] is expected_triggered
    assert swing["metrics"]["max_24h_change_c"] == change


def test_freeze_thaw_with_precipitation_raises_swing_to_moderate():
    payload = payload_with(
        hourly={"temperature_2m": repeating(2.0, 72)},
        daily={
            "time": ["2026-01-15", "2026-01-16", "2026-01-17"],
            "temperature_2m_max": [5.0, 5.0, 5.0],
            "temperature_2m_min": [-2.0, 1.0, 1.0],
            "precipitation_sum": [3.0, 0.0, 0.0],
        },
    )
    result = run_engine(payload)
    swing = hazard(result, "temperature_swing")
    assert swing["level"] == "moderate"
    assert swing["triggered"] is True
    assert swing["headline"] == "Temperature swing & ice watch"
    assert swing["metrics"]["freeze_thaw_precip_days"] == ["2026-01-15"]
    assert "black ice" in swing["explanation"]
    assert "raises the assessment to moderate" in swing["explanation"]


def test_freeze_thaw_without_precipitation_does_not_raise_swing():
    payload = payload_with(
        hourly={"temperature_2m": repeating(2.0, 72)},
        daily={
            "time": ["2026-01-15", "2026-01-16"],
            "temperature_2m_max": [5.0, 5.0],
            "temperature_2m_min": [-2.0, 1.0],
            "precipitation_sum": [0.0, 0.0],
        },
    )
    swing = hazard(run_engine(payload), "temperature_swing")
    assert swing["level"] == "low"
    assert swing["triggered"] is False
    assert swing["metrics"]["freeze_thaw_precip_days"] == []


@pytest.mark.parametrize(
    ("total_72h", "expected_level", "expected_triggered"),
    [(150.0, "severe", True), (149.0, "high", True), (100.0, "high", True), (99.0, "moderate", True), (50.0, "moderate", True), (49.0, "low", True), (25.0, "low", True), (24.0, "low", False)],
)
def test_flood_runoff_thresholds(total_72h, expected_level, expected_triggered):
    per_hour = total_72h / 72.0
    result = run_engine(payload_with(hourly={"precipitation": repeating(per_hour, 72)}))
    runoff = hazard(result, "flood_runoff")
    assert runoff["level"] == expected_level
    assert runoff["triggered"] is expected_triggered
    assert runoff["metrics"]["runoff_index_mm"] == pytest.approx(total_72h, abs=0.2)
    assert runoff["metrics"]["indicator_only"] is True
    assert "no river-gauge" in runoff["explanation"].lower()


def test_flood_runoff_adds_estimated_snowmelt_with_cap():
    rain = repeating(0.5, 72)  # 36 mm rain
    snow = repeating(0.0, 72)
    for index in range(60):
        snow[index] = 1.0  # 60 cm snowfall => 60 mm SWE
    temps = repeating(10.0, 72)  # 720 positive degree-hours => 75 mm potential, capped at 60 mm
    result = run_engine(payload_with(hourly={"precipitation": rain, "snowfall": snow, "temperature_2m": temps}))
    runoff = hazard(result, "flood_runoff")
    assert runoff["metrics"]["rain_72h_mm"] == pytest.approx(36.0)
    assert runoff["metrics"]["snowfall_72h_cm"] == pytest.approx(60.0)
    assert runoff["metrics"]["estimated_melt_mm"] == pytest.approx(60.0)
    assert runoff["metrics"]["runoff_index_mm"] == pytest.approx(96.0)
    assert runoff["level"] == "moderate"


def test_flood_runoff_requires_at_least_58_valid_hours():
    rain = repeating(1.0, 48)
    result = run_engine(payload_with(hourly={"precipitation": rain}))
    runoff = hazard(result, "flood_runoff")
    assert runoff["assessed"] is False
    assert runoff["level"] is None
    assert "58 valid steps" in runoff["explanation"]

    patchy = repeating(1.0, 72)
    for index in range(20):
        patchy[index] = None
    runoff_patchy = hazard(run_engine(payload_with(hourly={"precipitation": patchy})), "flood_runoff")
    assert runoff_patchy["assessed"] is False
    assert runoff_patchy["metrics"]["valid_hours"] == 52


# ---------------------------------------------------------------------------
# Response contract and guidance
# ---------------------------------------------------------------------------


def test_response_contract_is_complete_and_json_serialisable():
    import json

    result = run_engine(synthetic_winter_storm_payload())
    encoded = json.dumps(result)
    assert json.loads(encoded) == result
    for key in (
        "overall",
        "summary",
        "priority_actions",
        "hazards",
        "checklist",
        "emergency_guidance",
        "location",
        "data_gaps",
        "engine",
        "disclaimer",
    ):
        assert key in result
    assert [h["id"] for h in result["hazards"]] == list(HAZARD_ORDER)
    for entry in result["hazards"]:
        for key in (
            "id",
            "title",
            "assessed",
            "level",
            "score",
            "triggered",
            "headline",
            "explanation",
            "metrics",
            "recommendations",
            "checklist",
            "emergency",
        ):
            assert key in entry
        if entry["assessed"]:
            assert entry["level"] in ("low", "moderate", "high", "severe")
            assert 0 <= entry["score"] <= 100
            assert entry["recommendations"]
            assert entry["emergency"]
            assert isinstance(entry["metrics"], dict)


def test_high_and_severe_hazards_have_actionable_recommendations_and_emergency_guidance():
    storm = run_engine(synthetic_winter_storm_payload())
    snow = hazard(storm, "snowfall")
    assert snow["level"] == "high"
    assert "winter car kit" in " ".join(snow["recommendations"]).lower()
    assert "exhaust" in " ".join(snow["emergency"]).lower()

    cold = run_engine(payload_with(current={"apparent_temperature": -30.0}))
    cold_hazard = hazard(cold, "extreme_cold")
    assert cold_hazard["level"] == "severe"
    assert "frostbite" in " ".join(cold_hazard["emergency"]).lower()
    assert "never use outdoor fuel-burning appliances indoors".split()[0] in " ".join(cold_hazard["recommendations"]).lower()
    assert cold["overall"]["level"] == "severe"


def test_input_fixture_is_not_mutated_by_analysis():
    payload = synthetic_winter_storm_payload()
    original = copy.deepcopy(payload)
    run_engine(payload)
    assert payload == original


def test_hallucination_guard_no_ai_claims_and_no_official_warnings():
    result = run_engine(synthetic_winter_storm_payload())
    text = (result["summary"] + " " + " ".join(h["explanation"] for h in result["hazards"])).lower()
    assert "warning issued" not in text
    assert "official warning" not in text
    assert "ai model predicts" not in text
    assert result["engine"]["uses_ai_model"] is False
    assert "informational risk assessment" in result["disclaimer"]
