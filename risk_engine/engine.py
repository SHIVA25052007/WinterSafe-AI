"""Deterministic, transparent weather-safety risk engine.

Input: validated weather payload (normalised Open-Meteo forecast subset).
Output: overall assessment, eight hazard assessments, evidence, recommendations,
preparation checklist, emergency guidance and model metadata.

No machine-learning or generative-AI API is called. The module uses only the
Python standard library so the Lambda package stays small and fast.
"""

from __future__ import annotations

import math
from datetime import datetime, timezone
from typing import Any, Callable

# See the import note in app.py: this module must work both as part of the
# `risk_engine` package and as a flat module inside the Lambda bundle.
if __package__:
    from .thresholds import (
        DISCLAIMER,
        ENGINE_NAME,
        ENGINE_VERSION,
        GENERAL_CHECKLIST,
        GENERAL_EMERGENCY,
        HAZARD_ORDER,
        LEVEL_INFO,
        LEVELS,
        METHOD,
        THRESHOLDS_VERSION,
        USES_AI_MODEL,
    )
else:  # pragma: no cover - exercised by `sam local invoke` and in AWS Lambda
    from thresholds import (  # type: ignore[no-redef]
        DISCLAIMER,
        ENGINE_NAME,
        ENGINE_VERSION,
        GENERAL_CHECKLIST,
        GENERAL_EMERGENCY,
        HAZARD_ORDER,
        LEVEL_INFO,
        LEVELS,
        METHOD,
        THRESHOLDS_VERSION,
        USES_AI_MODEL,
    )


class InsufficientDataError(ValueError):
    """Raised when no hazard can be assessed from the supplied payload."""


# ---------------------------------------------------------------------------
# Action guidance, keyed by hazard and level. Kept beside the engine so the
# public response is self-contained; wording is informational, not official.
# ---------------------------------------------------------------------------

GUIDANCE: dict[str, dict[str, dict[str, list[str]]]] = {
    "temperature_swing": {
        "severe": {
            "recommendations": [
                "Expect a very large temperature change. Keep layered clothing, blankets and an emergency kit ready.",
                "Treat roads and walkways as potentially icy, especially after dark or on bridges and shaded stretches.",
                "Check heating, vehicle readiness and the welfare of older adults, children and anyone without reliable shelter.",
            ],
            "checklist": [
                "Prepare warm layers, gloves, a hat and waterproof footwear.",
                "Charge phone and power bank; keep a torch and first-aid kit handy.",
                "Check heating, antifreeze, screen wash and an ice scraper if you drive.",
            ],
            "emergency": [
                "If someone shows confusion, intense shivering or slurred speech in the cold, move them somewhere warm and seek urgent medical help.",
                "Avoid driving or walking on ice you cannot see; call local services if a road is unsafe.",
            ],
        },
        "high": {
            "recommendations": [
                "Plan for a sharp temperature change and dress in adjustable layers.",
                "Watch for black ice where precipitation coincides with freezing temperatures.",
                "Check on people who are vulnerable to cold or sudden heat.",
            ],
            "checklist": [
                "Keep warm layers and waterproof footwear accessible.",
                "Check heating and vehicle winter supplies before travelling.",
                "Charge your phone before heading out.",
            ],
            "emergency": [
                "Move anyone with hypothermia symptoms to a warm place and seek urgent medical help.",
                "Do not risk a fall on suspected black ice; find a safer route.",
            ],
        },
        "moderate": {
            "recommendations": [
                "Carry an extra layer and allow more time for travel as temperatures shift.",
                "Take extra care on pavements, steps and bridges if surfaces look wet or icy.",
                "Keep an eye on older neighbours, pets and anyone sleeping rough.",
            ],
            "checklist": [
                "Pack a warm layer and gloves for outdoor plans.",
                "Keep a small torch and charged phone within reach.",
            ],
            "emergency": [
                "If someone is uncomfortably cold or overheated, move them to a safer environment and seek advice if symptoms persist.",
                "Report dangerous ice or fallen hazards to the relevant local service.",
            ],
        },
        "low": {
            "recommendations": [
                "Keep a light layer handy for cooler evenings and changing conditions.",
                "Stay weather-aware if you will be outdoors for long periods.",
            ],
            "checklist": ["Check the forecast again before a long trip outdoors."],
            "emergency": [
                "If conditions worsen unexpectedly, move to shelter and follow local authority advice.",
            ],
        },
    },
    "extreme_cold": {
        "severe": {
            "recommendations": [
                "Avoid non-essential time outdoors. Exposed skin can be at risk in a short time.",
                "Keep heating safe and reliable; never use outdoor fuel-burning appliances indoors.",
                "Check on older adults, infants, people with chronic illness and anyone without adequate shelter.",
            ],
            "checklist": [
                "Wear a hat, gloves, scarf and windproof outer layers if you must go out.",
                "Keep blankets, warm drinks, food and medicines stocked at home.",
                "Protect pipes, pets and water supplies from freezing.",
            ],
            "emergency": [
                "For suspected frostbite or hypothermia, move indoors, remove wet clothing, warm gradually and call emergency services.",
                "Do not rub frostbitten skin or apply direct high heat such as a fire or hot water bottle.",
            ],
        },
        "high": {
            "recommendations": [
                "Limit time outdoors and cover exposed skin with warm layers.",
                "Bring pets inside and check that heating is working safely.",
                "Check on neighbours and relatives who are vulnerable to the cold.",
            ],
            "checklist": [
                "Prepare thermal layers, gloves, a hat and waterproof boots.",
                "Keep blankets, food and a charged phone available.",
                "Check antifreeze and carry a winter car kit if travelling.",
            ],
            "emergency": [
                "If you notice numbness, pale skin or confusion in the cold, move to a warm place and seek urgent medical help.",
                "Never bring a fuel-burning heater or generator into a closed indoor space.",
            ],
        },
        "moderate": {
            "recommendations": [
                "Dress in warm layers, especially if you will be outside for more than a short time.",
                "Keep exposed skin covered and carry gloves and a hat.",
                "Check on people who may struggle to stay warm.",
            ],
            "checklist": [
                "Pack gloves, a hat and an extra warm layer.",
                "Check that your heating and hot water are working.",
            ],
            "emergency": [
                "Seek urgent medical help for severe shivering, confusion or slurred speech after cold exposure.",
                "Warm someone with suspected hypothermia gradually and do not give alcohol.",
            ],
        },
        "low": {
            "recommendations": [
                "A warm jacket is sensible, especially after sunset or in wind.",
                "Keep an eye on children and older adults during long periods outdoors.",
            ],
            "checklist": ["Keep a warm layer and gloves accessible."],
            "emergency": [
                "If someone becomes very cold and drowsy, move them indoors and seek medical advice.",
            ],
        },
    },
    "extreme_heat": {
        "severe": {
            "recommendations": [
                "Stay in a cool or air-conditioned place and avoid outdoor activity during the hottest hours.",
                "Drink water regularly, even if you do not feel thirsty; avoid alcohol and heavy meals.",
                "Check on older adults, infants, outdoor workers and people who live alone.",
            ],
            "checklist": [
                "Keep water, oral rehydration supplies, light clothing and a fan or cooling plan ready.",
                "Know the signs of heat exhaustion and heat stroke.",
                "Never leave children or pets in a parked vehicle.",
            ],
            "emergency": [
                "Call emergency services for hot, dry skin, confusion, fainting or a very high temperature (possible heat stroke).",
                "While waiting, move the person to shade or cooling, loosen clothing and cool with water or damp cloths.",
            ],
        },
        "high": {
            "recommendations": [
                "Reduce strenuous outdoor activity and move it to cooler parts of the day.",
                "Drink water often and use shade, hats and loose light-coloured clothing.",
                "Check on people who are more vulnerable to heat.",
            ],
            "checklist": [
                "Carry a water bottle, hat and sunscreen.",
                "Plan errands for early morning or evening.",
                "Never leave children or pets in a parked vehicle.",
            ],
            "emergency": [
                "If someone feels faint, nauseous or confused in the heat, move them somewhere cool, give water if alert and seek medical help.",
                "Call emergency services for signs of heat stroke.",
            ],
        },
        "moderate": {
            "recommendations": [
                "Take breaks in the shade and drink water regularly.",
                "Limit intense outdoor exercise until it is cooler.",
                "Wear light, breathable clothing and a hat.",
            ],
            "checklist": [
                "Pack water and sun protection for outdoor plans.",
                "Plan frequent shade or indoor breaks.",
            ],
            "emergency": [
                "If someone develops heat exhaustion (headache, nausea, dizziness), cool them down and seek medical advice if symptoms persist.",
                "Call emergency services if symptoms include confusion or fainting.",
            ],
        },
        "low": {
            "recommendations": [
                "Keep water with you and take breaks if you are active outdoors.",
                "Use shade and sun protection during the middle of the day.",
            ],
            "checklist": ["Carry water for outdoor activity."],
            "emergency": [
                "If someone feels unwell in the heat, move them to shade and seek advice if needed.",
            ],
        },
    },
    "heavy_rain": {
        "severe": {
            "recommendations": [
                "Avoid non-essential travel. Never walk, cycle or drive through floodwater.",
                "Move away from low-lying ground, underpasses, basements and fast-flowing water.",
                "Keep devices charged and be ready to follow official evacuation instructions.",
            ],
            "checklist": [
                "Prepare a go-bag with documents, medicines, water, a torch and a power bank.",
                "Identify a safe route to higher ground and agree a family meeting point.",
                "Check gutters and drains only if it is safe to do so.",
            ],
            "emergency": [
                "If water is rising quickly, move to higher ground immediately and call emergency services if you are trapped or in danger.",
                "Do not touch electrical equipment that may be wet or submerged; avoid downed power lines.",
            ],
        },
        "high": {
            "recommendations": [
                "Avoid low-lying roads, underpasses and riverbanks; allow extra travel time.",
                "Keep rain gear and a charged phone with you and monitor local updates.",
                "Never drive through water of unknown depth.",
            ],
            "checklist": [
                "Pack waterproof clothing and protect documents and electronics in a dry bag.",
                "Check that drains near your home are clear, but only if safe.",
                "Keep a torch and power bank ready in case of power cuts.",
            ],
            "emergency": [
                "If floodwater threatens you, move to higher ground and call local emergency services.",
                "If you are in a vehicle and water is rising, leave early for higher ground; do not wait for the car to float.",
            ],
        },
        "moderate": {
            "recommendations": [
                "Carry rain protection and expect wet, slippery roads and reduced visibility.",
                "Avoid walking or driving through standing water you cannot see through.",
                "Check local conditions before outdoor plans and river activities.",
            ],
            "checklist": [
                "Take a waterproof jacket or umbrella and waterproof footwear.",
                "Protect your phone and important items from rain.",
            ],
            "emergency": [
                "If water starts entering your home, turn off utilities only if safe and move valuables and people to higher ground.",
                "Call emergency services if anyone is swept away or trapped by water.",
            ],
        },
        "low": {
            "recommendations": [
                "A rain jacket or umbrella may be useful; surfaces could be slippery.",
                "Keep an eye on local forecast updates if you will be outside for long.",
            ],
            "checklist": ["Pack light rain protection for outdoor plans."],
            "emergency": [
                "If conditions suddenly worsen, move away from streams, low spots and flooded roads.",
            ],
        },
    },
    "wind": {
        "severe": {
            "recommendations": [
                "Stay indoors and away from windows where possible. Avoid all non-essential travel.",
                "Keep clear of trees, power lines, scaffolding, signage and the coastline.",
                "Prepare for possible power cuts and keep devices charged.",
            ],
            "checklist": [
                "Secure or bring inside loose outdoor items, bins and garden furniture.",
                "Charge phones and power banks; keep a torch, food and water ready.",
                "Know how to shut off utilities safely if instructed.",
            ],
            "emergency": [
                "Treat downed power lines as live: stay well clear and call the utility or emergency services.",
                "If a building is damaged or you are told to evacuate, leave calmly and follow official instructions.",
            ],
        },
        "high": {
            "recommendations": [
                "Postpone non-essential outdoor plans, especially near trees, coastlines or exposed high ground.",
                "Secure loose objects outside and park away from trees where possible.",
                "Take extra care with high-sided vehicles, bridges and exposed roads.",
            ],
            "checklist": [
                "Bring in or tie down loose outdoor items.",
                "Charge your phone and keep a torch handy in case of power cuts.",
                "Carry a windproof layer and avoid exposed routes on foot or by bike.",
            ],
            "emergency": [
                "Stay away from fallen trees, damaged structures and downed power lines; call emergency services if someone is injured.",
                "If driving becomes unsafe, slow down and stop in a sheltered place away from trees.",
            ],
        },
        "moderate": {
            "recommendations": [
                "Secure light outdoor items and take care on exposed roads and bridges.",
                "Be cautious around trees and loose branches, especially on foot or by bike.",
                "Consider indoor alternatives for activities in exposed places.",
            ],
            "checklist": [
                "Put away loose garden items or bins.",
                "Wear a windproof layer if you need to be outdoors.",
            ],
            "emergency": [
                "If a tree or structure is damaged, keep clear and call the relevant local service.",
                "Watch for flying debris near buildings and construction sites.",
            ],
        },
        "low": {
            "recommendations": [
                "It may feel breezy; a windproof layer will help outdoors.",
                "Keep loose items such as hats and light objects secure.",
            ],
            "checklist": ["Secure hats and light belongings outdoors."],
            "emergency": [
                "If winds strengthen unexpectedly, move away from trees and exposed high ground.",
            ],
        },
    },
    "thunderstorm": {
        "severe": {
            "recommendations": [
                "Stay indoors in a sturdy building or hard-topped vehicle and keep away from windows.",
                "Avoid open fields, water, tall isolated trees and hilltops. Stop outdoor activities.",
                "Unplug sensitive electronics if time permits and avoid plumbing during active lightning.",
            ],
            "checklist": [
                "Know where to shelter indoors before heading out.",
                "Charge your phone and keep a torch handy in case of power cuts.",
                "Secure loose outdoor objects that strong storm gusts could lift.",
            ],
            "emergency": [
                "If someone is struck by lightning, call emergency services immediately; they are safe to touch. Start CPR/AED if trained and needed.",
                "If you hear thunder, move indoors now and wait at least 30 minutes after the last thunder.",
            ],
        },
        "high": {
            "recommendations": [
                "Move indoors when storms approach and avoid open fields, water and tall isolated objects.",
                "Wait at least 30 minutes after the last thunder before resuming outdoor activities.",
                "Expect sudden heavy rain, lightning and gusty winds; adjust travel plans.",
            ],
            "checklist": [
                "Plan an indoor shelter option for the day.",
                "Charge your phone and avoid unnecessary use of wired electronics during lightning.",
                "Bring in loose outdoor items that could blow around.",
            ],
            "emergency": [
                "Call emergency services if someone is struck by lightning; start CPR/AED if trained and needed.",
                "If lightning is nearby, avoid sheltering under isolated trees or open shelters.",
            ],
        },
        "moderate": {
            "recommendations": [
                "Thunderstorms are forecast. Have a plan to shelter indoors quickly if you hear thunder.",
                "Avoid open fields, lakes, beaches and hilltops if storms develop.",
                "Wait at least 30 minutes after the last thunder before going back outside.",
            ],
            "checklist": [
                "Check where you can shelter indoors during outdoor plans.",
                "Keep a charged phone with you for updates.",
            ],
            "emergency": [
                "If someone is struck by lightning, call emergency services and start CPR/AED if trained and needed.",
                "If you hear thunder, go indoors immediately; being under a tree is not safe.",
            ],
        },
        "low": {
            "recommendations": [
                "No thunderstorm signal stands out in the forecast window, but weather can change.",
                "If you hear thunder later, move indoors and wait 30 minutes after the last thunder.",
            ],
            "checklist": ["Know where you would shelter if a storm develops."],
            "emergency": [
                "If thunder is heard, stop water activities and move to a sturdy building or hard-topped vehicle.",
            ],
        },
    },
    "snowfall": {
        "severe": {
            "recommendations": [
                "Avoid non-essential travel. Heavy snow and ice can make roads impassable.",
                "Stay warm indoors and keep emergency supplies ready in case of power cuts.",
                "If you must travel, carry a winter car kit and tell someone your route.",
            ],
            "checklist": [
                "Stock food, water, medicines, blankets, a torch and charged devices.",
                "Prepare a car kit with warm clothes, a blanket, food, water, a torch and a shovel.",
                "Clear snow and treat icy paths safely; help neighbours who may need assistance.",
            ],
            "emergency": [
                "If trapped in a vehicle, stay with it, call emergency services and run the engine only briefly with the exhaust cleared.",
                "For suspected hypothermia or frostbite, warm gradually and seek urgent medical help.",
            ],
        },
        "high": {
            "recommendations": [
                "Delay non-essential travel and expect slippery roads, poor visibility and delays.",
                "Dress in warm waterproof layers and keep your head, hands and feet covered.",
                "Keep a winter car kit and a charged phone with you if you must go out.",
            ],
            "checklist": [
                "Pack a blanket, warm layers, food, water, torch and phone charger in your vehicle.",
                "Have a snow shovel, ice scraper and salt or grit ready at home.",
                "Wear footwear with good grip on snow and ice.",
            ],
            "emergency": [
                "If you get stuck, stay with your vehicle, call for help and keep the exhaust pipe clear of snow.",
                "Move anyone with numbness, confusion or severe shivering to warmth and seek urgent medical help.",
            ],
        },
        "moderate": {
            "recommendations": [
                "Expect slippery surfaces and allow extra time for travel; take care on steps and pavements.",
                "Wear waterproof, grippy footwear and warm layers if going outside.",
                "Check local travel conditions before setting out.",
            ],
            "checklist": [
                "Carry gloves, a hat, a warm jacket and footwear with grip.",
                "Keep an ice scraper and screen wash in your vehicle.",
            ],
            "emergency": [
                "If you fall or encounter dangerous ice, move to a safe place and seek help if injured.",
                "Watch for signs of hypothermia if you are outdoors for long periods.",
            ],
        },
        "low": {
            "recommendations": [
                "Light snow or ice is possible; watch for slick patches on steps and bridges.",
                "Wear shoes with good grip and keep warm layers handy.",
            ],
            "checklist": ["Check footwear grip before walking in cold, wet conditions."],
            "emergency": [
                "If surfaces freeze unexpectedly, avoid rushing and help others avoid slips.",
            ],
        },
    },
    "flood_runoff": {
        "severe": {
            "recommendations": [
                "Heavy rain and snowmelt could produce significant runoff. Be ready to move to higher ground.",
                "Avoid riverbanks, streams, basements, underpasses and low-lying roads.",
                "Follow evacuation orders and official updates immediately if they are issued.",
            ],
            "checklist": [
                "Prepare a go-bag with documents, medicines, water, snacks, a torch and a power bank.",
                "Identify safe higher ground and a route that avoids watercourses.",
                "Move valuables and important documents above expected water levels if safe.",
            ],
            "emergency": [
                "If water is rising, move to higher ground now and call emergency services if trapped or in danger.",
                "Never walk, swim or drive through floodwater; just 15 cm of moving water can knock you off your feet.",
            ],
        },
        "high": {
            "recommendations": [
                "Be ready for localised flooding and avoid low-lying routes, riverbanks and basements.",
                "Keep an eye on official local updates and be prepared to move to higher ground.",
                "Check that neighbours who may need help have a plan.",
            ],
            "checklist": [
                "Charge devices and keep a torch, water and essential medicines ready.",
                "Know a safe route to higher ground.",
                "Clear drains only if it is safe and you can do so without entering water.",
            ],
            "emergency": [
                "If floodwater approaches your home, move people and essentials to higher ground and call emergency services if in danger.",
                "Do not drive through flooded roads; turn around and choose another route.",
            ],
        },
        "moderate": {
            "recommendations": [
                "Rain and possible snowmelt may raise water levels in streams, drains and low-lying areas.",
                "Avoid walking or driving through flooded patches and keep clear of fast-flowing water.",
                "Monitor local conditions if you live or travel near rivers or coastlines.",
            ],
            "checklist": [
                "Check that your phone is charged and you know where higher ground is.",
                "Keep important items off floors in basements or low rooms.",
            ],
            "emergency": [
                "If water enters your home, avoid electrical hazards and move to higher ground; call emergency services if in danger.",
                "Keep children and pets away from swollen streams and drains.",
            ],
        },
        "low": {
            "recommendations": [
                "The rainfall-runoff indicator is low, but localised ponding can still happen during downpours.",
                "Avoid walking or driving through water of unknown depth.",
            ],
            "checklist": ["Keep drains near your home clear of leaves where safe."],
            "emergency": [
                "If you encounter fast-flowing or deep water, turn around and find a safer route.",
            ],
        },
    },
}


# ---------------------------------------------------------------------------
# Small numeric helpers
# ---------------------------------------------------------------------------


def _is_num(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(float(value))


def _r(value: float | None, digits: int = 1) -> float | None:
    return None if value is None else round(float(value), digits)


def _f(value: float | None, digits: int = 1, unit: str = "") -> str:
    if value is None:
        return "n/a"
    return f"{value:.{digits}f}{unit}"


def _clean(values: Any) -> list[float | None]:
    if not isinstance(values, list):
        return []
    return [float(v) if _is_num(v) else None for v in values]


def _slice(series: Any, start: int, length: int) -> list[float | None]:
    values = _clean(series)
    if start >= len(values):
        return []
    return values[start : start + length]


def _max_known(values: list[float | None]) -> float | None:
    known = [v for v in values if v is not None]
    return max(known) if known else None


def _min_known(values: list[float | None]) -> float | None:
    known = [v for v in values if v is not None]
    return min(known) if known else None


def _rolling_max_sum(values: list[float | None], window: int, min_fraction: float = 0.8) -> float | None:
    """Largest sum over any `window`-length slice with enough valid values."""
    if window <= 0 or len(values) < window:
        return None
    minimum_valid = math.ceil(window * min_fraction)
    best: float | None = None
    for start in range(0, len(values) - window + 1):
        segment = values[start : start + window]
        valid = [v for v in segment if v is not None]
        if len(valid) >= minimum_valid:
            total = sum(valid)
            if best is None or total > best:
                best = total
    return best


def _fixed_window_sum(values: list[float | None], window: int, min_fraction: float = 0.8) -> float | None:
    """Sum over the first `window` values, only if the full window is present."""
    if len(values) < window:
        return None
    return _rolling_max_sum(values[:window], window, min_fraction)


def _find_start_index(hourly: dict, current: dict) -> int:
    times = hourly.get("time") or []
    current_time = current.get("time")
    if isinstance(current_time, str) and times:
        for index, stamp in enumerate(times):
            if isinstance(stamp, str) and stamp >= current_time:
                return index
    return 0


def _series_from_hourly(hourly: dict, key: str) -> list[float | None]:
    return _clean(hourly.get(key))


def _daily(day_index: int, daily: dict, key: str) -> float | None:
    values = _clean(daily.get(key))
    if 0 <= day_index < len(values):
        return values[day_index]
    return None


def _daily_day_count(daily: dict) -> int:
    lengths = []
    for key in (
        "time",
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "apparent_temperature_max",
        "apparent_temperature_min",
        "precipitation_sum",
        "rain_sum",
        "showers_sum",
        "snowfall_sum",
    ):
        if key in daily and isinstance(daily[key], list):
            lengths.append(len(daily[key]))
    return max(lengths) if lengths else 0


def _daily_precip_signal(daily: dict, day_index: int) -> float | None:
    total = _daily(day_index, daily, "precipitation_sum")
    if total is not None:
        return total
    parts = [
        _daily(day_index, daily, "rain_sum"),
        _daily(day_index, daily, "showers_sum"),
        _daily(day_index, daily, "snowfall_sum"),
    ]
    known = [p for p in parts if p is not None]
    return sum(known) if known else None


def _pick_tier(value: float | None, tiers: list[tuple[str, float | None, int]], *, lower_is_worse: bool) -> tuple[str, str, int, bool]:
    """Pick a (level, tier_id, score, triggered) tuple from ordered tier rules.

    tiers is ordered from most to least severe, ending with a sentinel threshold
    of None mapped to ("low", "minimal", score, False).
    """
    if value is None:
        return "low", "minimal", 6, False
    for level, threshold, score in tiers:
        if threshold is None:
            return "low", level + "_none", score, False
        if lower_is_worse:
            if value <= threshold:
                return level, level, score, True
        else:
            if value >= threshold:
                return level, level, score, True
    return "low", "none", 6, False


def _guidance(hazard: str, level: str) -> dict[str, list[str]]:
    return GUIDANCE[hazard][level]


def _make_hazard(
    hazard_id: str,
    title: str,
    level: str | None,
    score: int | None,
    triggered: bool,
    headline: str,
    explanation: str,
    metrics: dict[str, Any] | None,
    *,
    assessed: bool = True,
    data_note: str | None = None,
    guidance_level: str | None = None,
) -> dict[str, Any]:
    if not assessed or level is None:
        return {
            "id": hazard_id,
            "title": title,
            "assessed": False,
            "level": None,
            "score": None,
            "triggered": False,
            "headline": "Not enough data",
            "explanation": data_note or "Required forecast fields were not supplied, so this hazard was not assessed.",
            "metrics": metrics or {},
            "recommendations": [],
            "checklist": [],
            "emergency": [],
        }
    action = _guidance(hazard_id, guidance_level or level)
    return {
        "id": hazard_id,
        "title": title,
        "assessed": True,
        "level": level,
        "score": int(score if score is not None else 6),
        "triggered": bool(triggered),
        "headline": headline,
        "explanation": explanation,
        "metrics": metrics or {},
        "recommendations": action["recommendations"],
        "checklist": action["checklist"],
        "emergency": action["emergency"],
    }


# ---------------------------------------------------------------------------
# Hazard assessments
# ---------------------------------------------------------------------------


def _assess_temperature_swing(hourly: dict, daily: dict, current: dict, start: int) -> dict[str, Any]:
    temperatures = _slice(hourly.get("temperature_2m"), start, 168)
    changes: list[float] = []
    if len(temperatures) >= 25:
        # Look at 24-hour-apart pairs beginning in the next 48 hours.
        for offset in range(0, min(48, len(temperatures) - 24)):
            first = temperatures[offset]
            second = temperatures[offset + 24]
            if first is not None and second is not None:
                changes.append(abs(second - first))
    max_change = max(changes) if changes else None
    source = "hourly 24-hour temperature change"

    day_count = _daily_day_count(daily)
    if max_change is None and day_count >= 2:
        means: list[float] = []
        for index in range(day_count):
            high = _daily(index, daily, "temperature_2m_max")
            low = _daily(index, daily, "temperature_2m_min")
            if high is not None and low is not None:
                means.append((high + low) / 2.0)
        if len(means) >= 2:
            max_change = max(abs(means[i + 1] - means[i]) for i in range(len(means) - 1))
            source = "difference between daily mean temperatures"

    freeze_thaw_days: list[str] = []
    times = daily.get("time") if isinstance(daily.get("time"), list) else []
    for index in range(min(5, day_count)):
        high = _daily(index, daily, "temperature_2m_max")
        low = _daily(index, daily, "temperature_2m_min")
        precip = _daily_precip_signal(daily, index)
        if high is None or low is None or precip is None:
            continue
        if low <= 0.0 and high >= 3.0 and precip > 0.0:
            label = times[index] if index < len(times) and isinstance(times[index], str) and times[index] else f"day {index + 1}"
            freeze_thaw_days.append(label)

    if max_change is None and not freeze_thaw_days:
        return _make_hazard(
            "temperature_swing",
            "Temperature swing",
            None,
            None,
            False,
            "Not enough data",
            "",
            {},
            assessed=False,
            data_note="At least 25 hourly temperature steps or 2 daily high/low pairs are needed to assess temperature change.",
        )

    tier_level, tier_id, score, triggered = _pick_tier(
        max_change,
        [
            ("severe", 20.0, 92),
            ("high", 14.0, 74),
            ("moderate", 10.0, 50),
            ("low", 6.0, 20),
            ("none", None, 8),
        ],
        lower_is_worse=False,
    )
    headline_base = {
        "severe": "Very large temperature swing",
        "high": "Large temperature swing",
        "moderate": "Notable temperature swing",
        "low": "Moderate temperature change",
        "none": "Temperatures are steady",
    }[tier_level if tier_id != "none_none" else "none"]
    if tier_id == "none_none":
        tier_level = "low"

    level = tier_level
    guidance_level: str | None = None
    boosted = False
    if freeze_thaw_days and level in ("low",):
        level = "moderate"
        score = max(score, 50)
        triggered = True
        guidance_level = "moderate"
        boosted = True

    if level == "low":
        headline = "Temperatures are steady" if not triggered else "Moderate temperature change"
    else:
        headline = {
            "moderate": "Temperature swing & ice watch",
            "high": "Large temperature swing",
            "severe": "Very large temperature swing",
        }.get(level, headline_base)

    parts: list[str] = []
    if max_change is not None:
        parts.append(
            f"The largest 24-hour change in the next 72 hours is {_f(max_change, 1, '°C')} "
            f"(from {source})."
        )
    else:
        parts.append("There were not enough temperature steps to measure a 24-hour change.")
    if freeze_thaw_days:
        day_text = ", ".join(freeze_thaw_days[:3])
        parts.append(
            f"A freeze–thaw cycle (low ≤ 0°C, high ≥ 3°C) with precipitation is forecast for {day_text}; "
            "wet surfaces could refreeze into black ice."
        )
    if boosted:
        parts.append("The freeze–thaw signal raises the assessment to moderate.")
    elif level == "low" and triggered:
        parts.append("This is below the moderate threshold (10°C) but worth a light check.")
    elif level == "low":
        parts.append("This is below the 6°C low-guidance threshold.")

    metrics = {
        "max_24h_change_c": _r(max_change),
        "freeze_thaw_precip_days": freeze_thaw_days,
        "measurement_source": source if max_change is not None else None,
    }
    return _make_hazard(
        "temperature_swing",
        "Temperature swing",
        level,
        score,
        triggered,
        headline,
        " ".join(parts),
        metrics,
        guidance_level=guidance_level,
    )


def _assess_extreme_cold(hourly: dict, daily: dict, current: dict, start: int) -> dict[str, Any]:
    values: list[float] = []
    current_apparent = current.get("apparent_temperature")
    if current_apparent is None:
        current_apparent = current.get("temperature_2m")
    if current_apparent is not None:
        values.append(float(current_apparent))
    hourly_apparent = _slice(hourly.get("apparent_temperature"), start, 24)
    if any(v is not None for v in hourly_apparent):
        values.extend(v for v in hourly_apparent if v is not None)
    else:
        hourly_temp = _slice(hourly.get("temperature_2m"), start, 24)
        values.extend(v for v in hourly_temp if v is not None)
    for day in range(min(3, _daily_day_count(daily))):
        daily_min = _daily(day, daily, "apparent_temperature_min")
        if daily_min is None:
            daily_min = _daily(day, daily, "temperature_2m_min")
        if daily_min is not None:
            values.append(float(daily_min))

    if not values:
        return _make_hazard(
            "extreme_cold",
            "Extreme cold",
            None,
            None,
            False,
            "Not enough data",
            "",
            {},
            assessed=False,
            data_note="Apparent or air temperature is needed to assess cold stress.",
        )

    min_feels = min(values)
    level, tier_id, score, triggered = _pick_tier(
        min_feels,
        [
            ("severe", -25.0, 96),
            ("high", -15.0, 78),
            ("moderate", -5.0, 52),
            ("low", 2.0, 20),
            ("none", None, 8),
        ],
        lower_is_worse=True,
    )
    if tier_id == "none_none":
        level = "low"
    headline = {
        "severe": "Severe cold stress risk",
        "high": "Dangerous cold",
        "moderate": "Cold stress risk",
        "low": "Chilly conditions",
        "none_none": "No cold-stress signal",
    }[tier_id if tier_id != "none" else "none_none"]
    if tier_id == "low":
        headline = "Cool to chilly conditions"
    threshold_text = {
        "severe": "≤ -25°C",
        "high": "≤ -15°C",
        "moderate": "≤ -5°C",
        "low": "≤ 2°C",
    }.get(level)
    if triggered and threshold_text:
        explanation = (
            f"Lowest feels-like temperature is {_f(min_feels, 1, '°C')} in the next 72 hours "
            f"(this level starts at {threshold_text}). Exposed skin and prolonged time outdoors need extra care."
        )
    else:
        explanation = (
            f"Lowest feels-like temperature is {_f(min_feels, 1, '°C')} in the next 72 hours, "
            "above the 2°C cold-guidance threshold."
        )
    return _make_hazard(
        "extreme_cold",
        "Extreme cold",
        level,
        score,
        triggered,
        headline,
        explanation,
        {"min_feels_like_c": _r(min_feels), "window": "current + next 24h + daily lows (3 days)"},
    )


def _assess_extreme_heat(hourly: dict, daily: dict, current: dict, start: int) -> dict[str, Any]:
    values: list[float] = []
    current_apparent = current.get("apparent_temperature")
    if current_apparent is None:
        current_apparent = current.get("temperature_2m")
    if current_apparent is not None:
        values.append(float(current_apparent))
    hourly_apparent = _slice(hourly.get("apparent_temperature"), start, 24)
    if any(v is not None for v in hourly_apparent):
        values.extend(v for v in hourly_apparent if v is not None)
    else:
        hourly_temp = _slice(hourly.get("temperature_2m"), start, 24)
        values.extend(v for v in hourly_temp if v is not None)
    for day in range(min(3, _daily_day_count(daily))):
        daily_max = _daily(day, daily, "apparent_temperature_max")
        if daily_max is None:
            daily_max = _daily(day, daily, "temperature_2m_max")
        if daily_max is not None:
            values.append(float(daily_max))

    if not values:
        return _make_hazard(
            "extreme_heat",
            "Extreme heat",
            None,
            None,
            False,
            "Not enough data",
            "",
            {},
            assessed=False,
            data_note="Apparent or air temperature is needed to assess heat stress.",
        )

    max_feels = max(values)
    level, tier_id, score, triggered = _pick_tier(
        max_feels,
        [
            ("severe", 41.0, 95),
            ("high", 35.0, 76),
            ("moderate", 30.0, 50),
            ("low", 27.0, 18),
            ("none", None, 6),
        ],
        lower_is_worse=False,
    )
    if tier_id == "none_none":
        level = "low"
    headline = {
        "severe": "Severe heat-stress risk",
        "high": "Dangerous heat",
        "moderate": "Heat caution",
        "low": "Warm conditions",
        "none_none": "No heat-stress signal",
    }[tier_id if tier_id != "none" else "none_none"]
    if tier_id == "low":
        headline = "Warm to very warm"
    threshold_text = {
        "severe": "≥ 41°C",
        "high": "≥ 35°C",
        "moderate": "≥ 30°C",
        "low": "≥ 27°C",
    }.get(level)
    if triggered and threshold_text:
        explanation = (
            f"Highest feels-like temperature is {_f(max_feels, 1, '°C')} in the next 72 hours "
            f"(this level starts at {threshold_text}). Hydration, shade and limiting midday exertion matter."
        )
    else:
        explanation = (
            f"Highest feels-like temperature is {_f(max_feels, 1, '°C')} in the next 72 hours, "
            "below the 27°C heat-guidance threshold."
        )
    return _make_hazard(
        "extreme_heat",
        "Extreme heat",
        level,
        score,
        triggered,
        headline,
        explanation,
        {"max_feels_like_c": _r(max_feels), "window": "current + next 24h + daily highs (3 days)"},
    )


def _assess_heavy_rain(hourly: dict, daily: dict, current: dict, start: int) -> dict[str, Any]:
    precipitation = _slice(hourly.get("precipitation"), start, 72)
    used_current_only = False
    if not any(v is not None for v in precipitation):
        if not any(v is not None for v in _slice(hourly.get("rain"), start, 72)):
            current_precip = current.get("precipitation")
            if current_precip is None:
                current_precip = current.get("rain")
            if current_precip is None:
                return _make_hazard(
                    "heavy_rain",
                    "Heavy rainfall",
                    None,
                    None,
                    False,
                    "Not enough data",
                    "",
                    {},
                    assessed=False,
                    data_note="Hourly precipitation (or current precipitation) is needed to assess rainfall intensity.",
                )
            max_1h = float(current_precip)
            max_24h = None
            used_current_only = True
        else:
            precipitation = _slice(hourly.get("rain"), start, 72)
    if not used_current_only:
        next_24 = precipitation[:24]
        max_1h = _max_known(next_24)
        if max_1h is None:
            current_precip = current.get("precipitation")
            if current_precip is None:
                current_precip = current.get("rain")
            if current_precip is not None:
                max_1h = float(current_precip)
        max_24h = _rolling_max_sum(precipitation, 24)

    if max_1h is None and max_24h is None:
        return _make_hazard(
            "heavy_rain",
            "Heavy rainfall",
            None,
            None,
            False,
            "Not enough data",
            "",
            {},
            assessed=False,
            data_note="No usable precipitation values were supplied.",
        )

    tier = None
    rules = [
        ("severe", lambda h, d: (h is not None and h >= 20.0) or (d is not None and d >= 120.0), 94, "Very heavy rainfall signal"),
        ("high", lambda h, d: (h is not None and h >= 10.0) or (d is not None and d >= 60.0), 76, "Heavy rainfall signal"),
        ("moderate", lambda h, d: (h is not None and h >= 5.0) or (d is not None and d >= 25.0), 50, "Persistent or heavy showers"),
        ("low", lambda h, d: (h is not None and h >= 1.0) or (d is not None and d >= 5.0), 18, "Some rain expected"),
    ]
    for rule_level, rule, rule_score, rule_headline in rules:
        if rule(max_1h, max_24h):
            tier = (rule_level, rule_score, rule_headline)
            break
    if tier is None:
        level, score, triggered, headline = "low", 6, False, "Little rain indicated"
    else:
        level, score, headline = tier
        triggered = True

    if triggered:
        explanation = (
            f"Maximum hourly precipitation in the next 24 hours is {_f(max_1h, 1, 'mm')} and the maximum "
            f"rolling 24-hour total in the next 72 hours is {_f(max_24h, 1, 'mm')}. "
            "This is based on forecast amounts, not rain probability."
        )
    else:
        explanation = (
            f"Maximum hourly precipitation is {_f(max_1h, 1, 'mm')} and the maximum rolling 24-hour total is "
            f"{_f(max_24h, 1, 'mm')}, below the 1 mm / 5 mm low-guidance thresholds."
        )
    if used_current_only:
        explanation += " Only current precipitation was available, so 24-hour accumulation could not be checked."
    return _make_hazard(
        "heavy_rain",
        "Heavy rainfall",
        level,
        score,
        triggered,
        headline,
        explanation,
        {"max_1h_mm": _r(max_1h), "max_24h_mm": _r(max_24h), "current_only": used_current_only},
    )


def _assess_wind(hourly: dict, daily: dict, current: dict, start: int) -> dict[str, Any]:
    peak_gusts: list[float] = []
    peak_sustained: list[float] = []
    for value in (current.get("wind_gusts_10m"),):
        if value is not None:
            peak_gusts.append(float(value))
    for value in (current.get("wind_speed_10m"),):
        if value is not None:
            peak_sustained.append(float(value))
    hourly_gusts = _slice(hourly.get("wind_gusts_10m"), start, 24)
    hourly_sustained = _slice(hourly.get("wind_speed_10m"), start, 24)
    peak_gusts.extend(v for v in hourly_gusts if v is not None)
    peak_sustained.extend(v for v in hourly_sustained if v is not None)

    # Fall back to consecutive daily maxima when hourly wind data is absent.
    if not hourly_gusts and not hourly_sustained and len(peak_gusts) <= 1 and len(peak_sustained) <= 1:
        for day in range(min(2, _daily_day_count(daily))):
            daily_gust = _daily(day, daily, "wind_gusts_10m_max")
            daily_speed = _daily(day, daily, "wind_speed_10m_max")
            if daily_gust is not None:
                peak_gusts.append(float(daily_gust))
            if daily_speed is not None:
                peak_sustained.append(float(daily_speed))

    max_gust = max(peak_gusts) if peak_gusts else None
    max_sustained = max(peak_sustained) if peak_sustained else None
    if max_gust is None and max_sustained is None:
        return _make_hazard(
            "wind",
            "Damaging wind",
            None,
            None,
            False,
            "Not enough data",
            "",
            {},
            assessed=False,
            data_note="Wind speed or gust values are needed to assess wind risk.",
        )

    rules = [
        ("severe", lambda s, g: (g is not None and g >= 118.0) or (s is not None and s >= 89.0), 95, "Severe wind signal"),
        ("high", lambda s, g: (g is not None and g >= 90.0) or (s is not None and s >= 63.0), 78, "Damaging winds possible"),
        ("moderate", lambda s, g: (g is not None and g >= 63.0) or (s is not None and s >= 40.0), 52, "Strong winds"),
        ("low", lambda s, g: (g is not None and g >= 40.0) or (s is not None and s >= 25.0), 20, "Breezy to windy"),
    ]
    chosen = None
    for rule_level, rule, rule_score, rule_headline in rules:
        if rule(max_sustained, max_gust):
            chosen = (rule_level, rule_score, rule_headline)
            break
    if chosen is None:
        level, score, triggered, headline = "low", 8, False, "Light winds"
    else:
        level, score, headline = chosen
        triggered = True

    if triggered:
        explanation = (
            f"Peak gust in current conditions and the next 24 hours is {_f(max_gust, 1, 'km/h')} with "
            f"sustained wind up to {_f(max_sustained, 1, 'km/h')}. Loose objects, trees and high-sided vehicles "
            "are the main concerns."
        )
    else:
        explanation = (
            f"Peak gust is {_f(max_gust, 1, 'km/h')} and sustained wind is {_f(max_sustained, 1, 'km/h')}, "
            "below the 40 km/h gust / 25 km/h sustained low-guidance thresholds."
        )
    return _make_hazard(
        "wind",
        "Damaging wind",
        level,
        score,
        triggered,
        headline,
        explanation,
        {"max_gust_kmh": _r(max_gust), "max_sustained_kmh": _r(max_sustained), "window": "current + next 24h"},
    )


def _assess_thunderstorm(hourly: dict, daily: dict, current: dict, start: int) -> dict[str, Any]:
    codes: list[int] = []
    current_code = current.get("weather_code")
    if current_code is not None:
        codes.append(int(current_code))
    hourly_codes = _slice(hourly.get("weather_code"), start, 24)
    codes.extend(int(v) for v in hourly_codes if v is not None)
    any_code_signal = any(_is_num(v) for v in _slice(hourly.get("weather_code"), start, 24)) or current_code is not None
    if not any_code_signal:
        return _make_hazard(
            "thunderstorm",
            "Thunderstorm potential",
            None,
            None,
            False,
            "Not enough data",
            "",
            {},
            assessed=False,
            data_note="WMO weather codes are needed to assess thunderstorm potential.",
        )

    thunder_codes = sorted({code for code in codes if code in (95, 96, 99)})
    hail_codes = [code for code in thunder_codes if code in (96, 99)]
    max_gust = _max_known(_slice(hourly.get("wind_gusts_10m"), start, 24) + ([float(current["wind_gusts_10m"])] if _is_num(current.get("wind_gusts_10m")) else []))
    max_rain = _max_known(_slice(hourly.get("precipitation"), start, 24))
    max_cape = _max_known(_slice(hourly.get("cape"), start, 24))

    if hail_codes and ((max_gust is not None and max_gust >= 90.0) or (max_rain is not None and max_rain >= 20.0)):
        level, score, triggered, headline = "severe", 94, True, "Severe thunderstorm potential"
    elif hail_codes or (95 in thunder_codes and ((max_gust is not None and max_gust >= 75.0) or (max_rain is not None and max_rain >= 15.0) or (max_cape is not None and max_cape >= 1500.0))):
        level, score, triggered, headline = "high", 80, True, "Strong thunderstorm potential"
    elif 95 in thunder_codes:
        level, score, triggered, headline = "moderate", 50, True, "Thunderstorm potential"
    else:
        level, score, triggered, headline = "low", 6, False, "No thunderstorm signal"

    code_names = {95: "95 (thunderstorm)", 96: "96 (thunderstorm with slight hail)", 99: "99 (thunderstorm with heavy hail)"}
    code_list = ", ".join(code_names[c] for c in thunder_codes)
    if triggered:
        explanation = f"Forecast WMO weather codes in current conditions and the next 24 hours include {code_list}."
        drivers: list[str] = []
        if max_gust is not None:
            drivers.append(f"peak gust {_f(max_gust, 0, ' km/h')}")
        if max_rain is not None:
            drivers.append(f"peak hourly rain {_f(max_rain, 1, ' mm')}")
        if max_cape is not None:
            drivers.append(f"peak CAPE {_f(max_cape, 0, ' J/kg')}")
        if drivers:
            explanation += " Supporting forecast values: " + ", ".join(drivers) + "."
        explanation += " A forecast code indicates potential, not a confirmed ongoing storm."
    else:
        explanation = (
            "No thunderstorm code (95, 96 or 99) appears in current conditions or the next 24 hourly forecast steps. "
            "That does not guarantee storms will not develop."
        )
    hazard = _make_hazard(
        "thunderstorm",
        "Thunderstorm potential",
        level,
        score,
        triggered,
        headline,
        explanation,
        {
            "thunderstorm_codes": thunder_codes,
            "max_gust_kmh": _r(max_gust),
            "max_1h_precip_mm": _r(max_rain),
            "max_cape_jkg": _r(max_cape),
        },
    )
    if level == "moderate" and headline == "Thunderstorm potential":
        hazard["headline"] = "Thunderstorm potential"
    return hazard


def _assess_snowfall(hourly: dict, daily: dict, current: dict, start: int) -> dict[str, Any]:
    snowfall = _slice(hourly.get("snowfall"), start, 72)
    max_1h = _max_known(snowfall[:24])
    if max_1h is None and _is_num(current.get("snowfall")):
        max_1h = float(current["snowfall"])
    max_24h = _rolling_max_sum(snowfall, 24) if len(snowfall) >= 24 else None

    codes: list[int] = []
    if _is_num(current.get("weather_code")):
        codes.append(int(current["weather_code"]))
    codes.extend(int(v) for v in _slice(hourly.get("weather_code"), start, 24) if v is not None)
    freezing_codes = sorted({c for c in codes if c in (56, 57, 66, 67)})

    has_snow_data = any(v is not None for v in snowfall) or _is_num(current.get("snowfall"))
    any_codes = bool(codes)
    if not has_snow_data and not any_codes:
        return _make_hazard(
            "snowfall",
            "Snow & ice",
            None,
            None,
            False,
            "Not enough data",
            "",
            {},
            assessed=False,
            data_note="Hourly snowfall or WMO weather codes are needed to assess snow and ice risk.",
        )

    rules = [
        ("severe", lambda h, d: (d is not None and d >= 30.0) or (h is not None and h >= 5.0), 94, "Heavy snow signal"),
        ("high", lambda h, d: (d is not None and d >= 15.0) or (h is not None and h >= 2.5), 76, "Significant snow accumulation"),
        ("moderate", lambda h, d: (d is not None and d >= 5.0) or (h is not None and h >= 1.0), 50, "Snow or ice possible"),
        ("low", lambda h, d: (d is not None and d >= 0.5) or (h is not None and h >= 0.1), 20, "Light snow possible"),
    ]
    chosen = None
    for rule_level, rule, rule_score, rule_headline in rules:
        if rule(max_1h, max_24h):
            chosen = (rule_level, rule_score, rule_headline)
            break
    if chosen is None:
        level, score, triggered, headline = "low", 8, False, "No snow or ice signal"
    else:
        level, score, headline = chosen
        triggered = True

    boosted = False
    if freezing_codes and level == "low":
        level = "moderate"
        score = max(score, 50)
        triggered = True
        boosted = True
        headline = "Freezing precipitation & ice risk"

    parts: list[str] = []
    if triggered and not boosted:
        parts.append(
            f"Maximum hourly snowfall in the next 24 hours is {_f(max_1h, 2, 'cm')} and the maximum rolling "
            f"24-hour snowfall in the next 72 hours is {_f(max_24h, 2, 'cm')}."
        )
    elif boosted:
        parts.append(
            f"Snowfall accumulation is low (1-hour max {_f(max_1h, 2, 'cm')}, 24-hour max {_f(max_24h, 2, 'cm')}), "
            "but freezing precipitation is forecast."
        )
    else:
        parts.append(
            f"Snowfall is minimal (1-hour max {_f(max_1h, 2, 'cm')}, 24-hour max {_f(max_24h, 2, 'cm')}) "
            "and no freezing precipitation code is present."
        )
    if freezing_codes:
        parts.append(
            "Forecast WMO codes include freezing precipitation ("
            + ", ".join(str(c) for c in freezing_codes)
            + "), which can glaze roads and walkways with ice."
        )
    if boosted:
        parts.append("Freezing precipitation raises this hazard to at least moderate.")
    elif level == "moderate" and headline == "Snow or ice possible":
        parts.append("Surfaces may become slippery, especially on untreated paths and bridges.")

    return _make_hazard(
        "snowfall",
        "Snow & ice",
        level,
        score,
        triggered,
        headline,
        " ".join(parts),
        {
            "max_1h_snowfall_cm": _r(max_1h, 2),
            "max_24h_snowfall_cm": _r(max_24h, 2),
            "freezing_precip_codes": freezing_codes,
        },
        guidance_level="moderate" if boosted else None,
    )


def _assess_flood_runoff(hourly: dict, daily: dict, current: dict, start: int) -> dict[str, Any]:
    precipitation = _slice(hourly.get("precipitation"), start, 72)
    if not any(v is not None for v in precipitation):
        precipitation = _slice(hourly.get("rain"), start, 72)
    rain_72h = _fixed_window_sum(precipitation, 72) if len(precipitation) >= 72 else None
    if rain_72h is None:
        valid_hours = sum(1 for v in precipitation if v is not None)
        return _make_hazard(
            "flood_runoff",
            "Runoff & flood indicator",
            None,
            None,
            False,
            "Not enough data",
            "",
            {"valid_hours": valid_hours},
            assessed=False,
            data_note=(
                "A 72-hour hourly precipitation series with at least 58 valid steps is required for the "
                "runoff indicator; fewer complete hours were supplied."
            ),
        )

    snowfall_72h = _slice(hourly.get("snowfall"), start, 72)
    temperatures_72h = _slice(hourly.get("temperature_2m"), start, 72)
    snow_known = [v for v in snowfall_72h if v is not None]
    snowfall_total_cm = sum(snow_known) if snow_known else 0.0
    snow_water_equivalent_mm = snowfall_total_cm * 1.0  # ~10:1 snow-to-liquid approximation => 1 mm per cm

    melt_potential_mm = 0.0
    if snow_water_equivalent_mm > 0.0 and temperatures_72h:
        positive_degree_hours = sum(max(0.0, v) for v in temperatures_72h if v is not None)
        # 2.5 mm melt per positive degree-day => 2.5/24 mm per positive degree-hour.
        melt_potential_mm = positive_degree_hours * (2.5 / 24.0)
    melt_mm = min(snow_water_equivalent_mm, melt_potential_mm)
    runoff_index_mm = rain_72h + melt_mm

    rules = [
        ("severe", 150.0, 92, "High runoff & flood indicator"),
        ("high", 100.0, 74, "Elevated runoff & flood indicator"),
        ("moderate", 50.0, 48, "Runoff watch"),
        ("low", 25.0, 18, "Some runoff possible"),
    ]
    level, score, triggered, headline = "low", 6, False, "Low runoff indicator"
    for rule_level, threshold, rule_score, rule_headline in rules:
        if runoff_index_mm >= threshold:
            level, score, triggered, headline = rule_level, rule_score, True, rule_headline
            break

    explanation = (
        f"Forecast 72-hour rain totals {_f(rain_72h, 1, ' mm')} and estimated snowmelt adds "
        f"{_f(melt_mm, 1, ' mm')} (from {_f(snowfall_total_cm, 1, ' cm')} forecast snowfall), giving a runoff index of "
        f"{_f(runoff_index_mm, 1, ' mm')}. This is a rainfall-runoff indicator only: no river-gauge, soil-moisture "
        "or official flood-warning data is used."
    )
    if not triggered:
        explanation = (
            f"Runoff index is {_f(runoff_index_mm, 1, ' mm')} ({_f(rain_72h, 1, ' mm')} rain + "
            f"{_f(melt_mm, 1, ' mm')} estimated snowmelt), below the 25 mm low-guidance threshold. "
            "This rainfall-runoff indicator uses no river-gauge, soil-moisture or official flood-warning data."
        )
    return _make_hazard(
        "flood_runoff",
        "Runoff & flood indicator",
        level,
        score,
        triggered,
        headline,
        explanation,
        {
            "rain_72h_mm": _r(rain_72h),
            "snowfall_72h_cm": _r(snowfall_total_cm),
            "estimated_melt_mm": _r(melt_mm),
            "runoff_index_mm": _r(runoff_index_mm),
            "indicator_only": True,
        },
    )


ASSESSORS: dict[str, Callable[[dict, dict, dict, int], dict[str, Any]]] = {
    "temperature_swing": _assess_temperature_swing,
    "extreme_cold": _assess_extreme_cold,
    "extreme_heat": _assess_extreme_heat,
    "heavy_rain": _assess_heavy_rain,
    "wind": _assess_wind,
    "thunderstorm": _assess_thunderstorm,
    "snowfall": _assess_snowfall,
    "flood_runoff": _assess_flood_runoff,
}


def _build_summary(overall: dict[str, Any], ranked: list[dict[str, Any]]) -> str:
    level = overall["level"]
    assessed = [h for h in ranked if h.get("assessed")]
    if level == "low":
        if assessed:
            top = assessed[0]
            if top.get("triggered"):
                return (
                    f"Overall risk is low, with no elevated hazard signal. The highest factor is "
                    f"{top['title']} (low), so routine precautions are enough."
                )
        return (
            "Overall risk is low: no elevated weather-safety hazard is indicated by the supplied forecast. "
            "Stay weather-aware and follow official local updates."
        )
    top = assessed[0]
    second = assessed[1] if len(assessed) > 1 else None
    sentence = f"Overall risk is {LEVEL_INFO[level]['label'].lower()}. The strongest signal is {top['title']} ({top['level']})."
    if second is not None and second.get("score") is not None and second["score"] >= 40:
        sentence = (
            f"Overall risk is {LEVEL_INFO[level]['label'].lower()}. The strongest signals are "
            f"{top['title']} ({top['level']}) and {second['title']} ({second['level']})."
        )
    sentence += " Review the priority actions and checklist before heading out."
    return sentence


def analyze_weather(payload: dict[str, Any]) -> dict[str, Any]:
    """Analyse a validated weather payload and return the full risk assessment."""
    location = payload.get("location") or {}
    current = payload.get("current") or {}
    hourly = payload.get("hourly") or {}
    daily = payload.get("daily") or {}

    start = _find_start_index(hourly, current)
    hazards: list[dict[str, Any]] = []
    for hazard_id in HAZARD_ORDER:
        hazards.append(ASSESSORS[hazard_id](hourly, daily, current, start))

    assessed = [h for h in hazards if h["assessed"]]
    if not assessed:
        raise InsufficientDataError(
            "No weather hazard could be assessed from the supplied fields. Provide current conditions, "
            "hourly forecast series or daily forecast values."
        )

    ranked = sorted(
        assessed,
        key=lambda h: (-(h["score"] if h["score"] is not None else 0), HAZARD_ORDER.index(h["id"])),
    )
    top = ranked[0]
    overall_level = top["level"] or "low"
    overall = {
        "level": overall_level,
        "label": LEVEL_INFO[overall_level]["label"],
        "score": int(top["score"] if top["score"] is not None else 0),
        "primary_hazard": top["id"],
        "primary_hazard_title": top["title"],
        "hazard_counts": {
            level: sum(1 for h in assessed if h["level"] == level) for level in LEVELS
        },
        "assessed_hazards": len(assessed),
        "not_assessed_hazards": [h["id"] for h in hazards if not h["assessed"]],
    }

    priority_actions: list[str] = []
    for hazard in ranked:
        if hazard.get("level") in ("severe", "high", "moderate") and hazard["triggered"]:
            for action in hazard["recommendations"]:
                if action not in priority_actions:
                    priority_actions.append(action)
    if not priority_actions:
        priority_actions = [
            "No elevated hazard is indicated. Stay weather-aware and re-check the forecast before long outdoor plans.",
            "Keep routine winter supplies ready: warm layers, a charged phone and a torch.",
        ]
    priority_actions = priority_actions[:5]

    checklist: list[dict[str, Any]] = []
    for index, text in enumerate(GENERAL_CHECKLIST):
        checklist.append({"id": f"general-{index + 1}", "hazard": "general", "text": text})
    for hazard in ranked:
        if hazard.get("level") in ("severe", "high", "moderate") and hazard["triggered"]:
            for index, text in enumerate(hazard["checklist"]):
                checklist.append(
                    {
                        "id": f"{hazard['id']}-{index + 1}",
                        "hazard": hazard["id"],
                        "text": text,
                    }
                )
    checklist = checklist[:14]

    emergency: list[str] = list(GENERAL_EMERGENCY)
    for hazard in ranked:
        if hazard.get("level") in ("severe", "high", "moderate") and hazard["triggered"]:
            for line in hazard["emergency"]:
                if line not in emergency:
                    emergency.append(line)
    emergency = emergency[:8]

    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    assessment = {
        "overall": overall,
        "summary": _build_summary(overall, ranked),
        "priority_actions": priority_actions,
        "hazards": hazards,
        "checklist": checklist,
        "emergency_guidance": emergency,
        "location": {
            "name": location.get("name"),
            "country": location.get("country"),
            "admin1": location.get("admin1"),
            "timezone": location.get("timezone"),
            "latitude": _r(location.get("latitude"), 4),
            "longitude": _r(location.get("longitude"), 4),
        },
        "data_gaps": [
            {"hazard": h["id"], "title": h["title"], "reason": h["explanation"]}
            for h in hazards
            if not h["assessed"]
        ],
        "engine": {
            "name": ENGINE_NAME,
            "version": ENGINE_VERSION,
            "method": METHOD,
            "uses_ai_model": USES_AI_MODEL,
            "thresholds_version": THRESHOLDS_VERSION,
            "generated_at_utc": now,
        },
        "disclaimer": DISCLAIMER,
    }
    return assessment
