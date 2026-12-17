"""Transparent thresholds and public metadata for the WinterSafe Risk Engine.

Every number in this module is intentionally human-readable so the model can be
audited from the API (`GET /api/thresholds`), the UI and `docs/RISK_MODEL.md`.
The engine is deterministic and rule-based. It does not call a machine-learning
or generative-AI service. The "AI" in WinterSafe AI refers to the automated
decision-support layer, not a hidden model.

These thresholds are informational guidance crafted for this project. They are
not official meteorological warning criteria. Always follow local authorities.
"""

from __future__ import annotations

ENGINE_NAME = "WinterSafe Risk Engine"
ENGINE_VERSION = "1.0.0"
THRESHOLDS_VERSION = "2026.12"
METHOD = "transparent-rule-based"
USES_AI_MODEL = False

DISCLAIMER = (
    "WinterSafe AI is an informational risk assessment based on forecast data and "
    "transparent thresholds. It is not an official government weather warning service. "
    "Always follow local authorities, official weather services and emergency instructions."
)

LEVELS = ("low", "moderate", "high", "severe")

LEVEL_INFO = {
    "low": {
        "label": "Low",
        "rank": 0,
        "color": "emerald",
        "description": "No elevated hazard signal is indicated. Stay weather-aware and keep routine winter precautions in mind.",
    },
    "moderate": {
        "label": "Moderate",
        "rank": 1,
        "color": "amber",
        "description": "Be aware and prepare. Conditions may affect travel, outdoor plans or vulnerable people.",
    },
    "high": {
        "label": "High",
        "rank": 2,
        "color": "orange",
        "description": "Take action. Limit unnecessary exposure, adjust travel and check on people at risk.",
    },
    "severe": {
        "label": "Severe",
        "rank": 3,
        "color": "rose",
        "description": "Act now. Avoid non-essential travel or exposure and be ready to follow official instructions.",
    },
}

HAZARD_ORDER = (
    "temperature_swing",
    "extreme_cold",
    "extreme_heat",
    "heavy_rain",
    "wind",
    "thunderstorm",
    "snowfall",
    "flood_runoff",
)

GENERAL_CHECKLIST = (
    "Keep your phone charged and a torch, power bank and basic first-aid kit within reach.",
    "Save your local emergency number and know how you would receive official alerts.",
)

GENERAL_EMERGENCY = (
    "If you or someone else is in immediate danger, contact your local emergency services now.",
    "Follow instructions from local authorities and official weather services over any app assessment.",
)

# The guide is returned verbatim by GET /api/thresholds and rendered in the UI.
THRESHOLD_GUIDE = [
    {
        "id": "temperature_swing",
        "title": "Temperature swing",
        "unit": "°C",
        "window": "Largest 24-hour change in the next 72 hours, plus a 5-day freeze–thaw check",
        "summary": "Flags rapid temperature changes and freeze–thaw cycles that can make roads and walkways icy.",
        "tiers": [
            {"level": "severe", "rule": "24-hour change ≥ 20°C"},
            {"level": "high", "rule": "24-hour change ≥ 14°C"},
            {"level": "moderate", "rule": "24-hour change ≥ 10°C, OR a freeze–thaw day (min ≤ 0°C, max ≥ 3°C) with precipitation"},
            {"level": "low", "rule": "24-hour change ≥ 6°C"},
        ],
        "note": "A freeze–thaw day raises a lower signal to at least moderate because black ice becomes possible.",
    },
    {
        "id": "extreme_cold",
        "title": "Extreme cold",
        "unit": "°C feels-like",
        "window": "Lowest feels-like temperature across current conditions, the next 24 hours and daily lows for the next 3 days",
        "summary": "Uses apparent temperature (wind chill) to estimate cold-stress risk such as frostbite and hypothermia.",
        "tiers": [
            {"level": "severe", "rule": "Feels-like ≤ -25°C"},
            {"level": "high", "rule": "Feels-like ≤ -15°C"},
            {"level": "moderate", "rule": "Feels-like ≤ -5°C"},
            {"level": "low", "rule": "Feels-like ≤ 2°C"},
        ],
        "note": "Falls back to air temperature when apparent temperature is unavailable.",
    },
    {
        "id": "extreme_heat",
        "title": "Extreme heat",
        "unit": "°C feels-like",
        "window": "Highest feels-like temperature across current conditions, the next 24 hours and daily highs for the next 3 days",
        "summary": "Uses apparent temperature to estimate heat-stress risk such as heat exhaustion and heat stroke.",
        "tiers": [
            {"level": "severe", "rule": "Feels-like ≥ 41°C"},
            {"level": "high", "rule": "Feels-like ≥ 35°C"},
            {"level": "moderate", "rule": "Feels-like ≥ 30°C"},
            {"level": "low", "rule": "Feels-like ≥ 27°C"},
        ],
        "note": "Falls back to air temperature when apparent temperature is unavailable.",
    },
    {
        "id": "heavy_rain",
        "title": "Heavy rainfall",
        "unit": "mm",
        "window": "Maximum hourly precipitation in the next 24 hours and maximum rolling 24-hour total in the next 72 hours",
        "summary": "Flags intense or persistent rainfall that can overwhelm drains and make travel hazardous.",
        "tiers": [
            {"level": "severe", "rule": "≥ 20 mm in 1 hour OR ≥ 120 mm in 24 hours"},
            {"level": "high", "rule": "≥ 10 mm in 1 hour OR ≥ 60 mm in 24 hours"},
            {"level": "moderate", "rule": "≥ 5 mm in 1 hour OR ≥ 25 mm in 24 hours"},
            {"level": "low", "rule": "≥ 1 mm in 1 hour OR ≥ 5 mm in 24 hours"},
        ],
        "note": "Based on forecast precipitation amounts, not rain probability.",
    },
    {
        "id": "wind",
        "title": "Damaging wind",
        "unit": "km/h",
        "window": "Maximum sustained wind and gust in current conditions and the next 24 hourly steps",
        "summary": "Highlights winds strong enough to bring down branches, disrupt travel or make being outdoors difficult.",
        "tiers": [
            {"level": "severe", "rule": "Gust ≥ 118 km/h OR sustained wind ≥ 89 km/h"},
            {"level": "high", "rule": "Gust ≥ 90 km/h OR sustained wind ≥ 63 km/h"},
            {"level": "moderate", "rule": "Gust ≥ 63 km/h OR sustained wind ≥ 40 km/h"},
            {"level": "low", "rule": "Gust ≥ 40 km/h OR sustained wind ≥ 25 km/h"},
        ],
        "note": "Thresholds are rounded approximations of Beaufort force 6, 8, 10 and 12 wind speeds.",
    },
    {
        "id": "thunderstorm",
        "title": "Thunderstorm potential",
        "unit": "WMO code / km/h / mm",
        "window": "WMO weather codes, gusts and hourly rain in current conditions and the next 24 hours",
        "summary": "Uses forecast thunderstorm codes (95, 96, 99) and accompanying wind or rain to flag lightning and hail potential.",
        "tiers": [
            {"level": "severe", "rule": "Code 96 or 99 (thunderstorm with hail) AND gust ≥ 90 km/h or hourly rain ≥ 20 mm"},
            {"level": "high", "rule": "Code 96 or 99, OR code 95 with gust ≥ 75 km/h, hourly rain ≥ 15 mm or CAPE ≥ 1500 J/kg"},
            {"level": "moderate", "rule": "Code 95 (thunderstorm) forecast"},
        ],
        "note": "A forecast code is not confirmation that a thunderstorm is occurring. CAPE is used only as supporting context.",
    },
    {
        "id": "snowfall",
        "title": "Snow & ice",
        "unit": "cm / WMO code",
        "window": "Maximum hourly snowfall in the next 24 hours, maximum rolling 24-hour snowfall in the next 72 hours and freezing-precipitation codes (56, 57, 66, 67)",
        "summary": "Flags snow accumulation and freezing rain or drizzle that can create icy surfaces.",
        "tiers": [
            {"level": "severe", "rule": "≥ 30 cm in 24 hours OR ≥ 5 cm in 1 hour"},
            {"level": "high", "rule": "≥ 15 cm in 24 hours OR ≥ 2.5 cm in 1 hour"},
            {"level": "moderate", "rule": "≥ 5 cm in 24 hours OR ≥ 1 cm in 1 hour OR freezing precipitation forecast"},
            {"level": "low", "rule": "≥ 0.5 cm in 24 hours OR ≥ 0.1 cm in 1 hour"},
        ],
        "note": "Freezing drizzle/rain codes raise a lower signal to at least moderate because of ice accumulation.",
    },
    {
        "id": "flood_runoff",
        "title": "Runoff & flood indicator",
        "unit": "mm runoff index",
        "window": "Next 72 hours of hourly precipitation, snowfall and temperature (at least 48 valid hours required)",
        "summary": "A rainfall-runoff indicator combining forecast rain with an estimate of snowmelt. It is not a flood warning.",
        "tiers": [
            {"level": "severe", "rule": "Runoff index ≥ 150 mm"},
            {"level": "high", "rule": "Runoff index ≥ 100 mm"},
            {"level": "moderate", "rule": "Runoff index ≥ 50 mm"},
            {"level": "low", "rule": "Runoff index ≥ 25 mm"},
        ],
        "note": (
            "Runoff index = 72-hour forecast rain + estimated snowmelt. Snow water equivalent is approximated as "
            "1 mm per 1 cm of forecast snowfall; melt potential is 2.5 mm per positive degree-day, capped at the "
            "snow water equivalent. No river-gauge, soil-moisture or official flood-alert data is used."
        ),
    },
]


def public_metadata() -> dict:
    """Metadata returned by /api/health and /api/thresholds."""
    return {
        "engine": ENGINE_NAME,
        "version": ENGINE_VERSION,
        "method": METHOD,
        "uses_ai_model": USES_AI_MODEL,
        "thresholds_version": THRESHOLDS_VERSION,
        "levels": [
            {"id": level, **LEVEL_INFO[level]} for level in LEVELS
        ],
        "hazards": THRESHOLD_GUIDE,
        "disclaimer": DISCLAIMER,
        "assumptions": [
            "Overall risk equals the single highest-scoring hazard; hazards are never averaged away.",
            "A hazard marked low is not a warning. It means no elevated signal was found in the supplied forecast.",
            "Rolling 24-hour sums require at least 80% of values in the window; 72-hour sums require at least 80% of 72 hours.",
            "Risk uses forecast weather supplied by the caller (normally Open-Meteo). No official alerts, radar or observations are ingested.",
            "CAPE (convective available potential energy) is used only as supporting context for thunderstorm potential.",
        ],
    }
