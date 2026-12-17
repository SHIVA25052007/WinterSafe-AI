"""Offline synthetic fixtures for tests and local `sam local invoke` demos.

These values are deliberately synthetic and clearly labelled. They are NEVER
served as live weather. The running frontend always fetches real Open-Meteo
data before asking the Lambda for a risk analysis.
"""

from __future__ import annotations

from datetime import datetime, timedelta


def synthetic_winter_storm_payload() -> dict:
    """Synthetic freezing-rain / wind / snow scenario for deterministic tests."""
    start = datetime(2026, 1, 15, 6, 0)
    hours = [start + timedelta(hours=i) for i in range(168)]
    temperature = []
    apparent = []
    precipitation = []
    snowfall = []
    weather_code = []
    wind_speed = []
    wind_gusts = []
    precip_prob = []
    for i, stamp in enumerate(hours):
        day = i // 24
        hour = stamp.hour
        if day == 0:
            temp = 3.0 if hour < 12 else -1.0
            temp = temp - (hour * 0.1)
            app = temp - 6.0
            precip = 3.0 if 6 <= hour <= 12 else 0.8
            snow = 0.0 if hour < 12 else 1.2
            code = 66 if 6 <= hour <= 9 else (73 if hour >= 12 else 61)
            gust = 48.0 + hour
            wind = 28.0 + hour * 0.5
            prob = 90 if 6 <= hour <= 12 else 60
        elif day == 1:
            temp = -4.0 + hour * 0.15
            app = temp - 8.0
            precip = 1.5 if 2 <= hour <= 8 else 0.0
            snow = 2.8 if 2 <= hour <= 8 else 0.0
            code = 75 if 2 <= hour <= 8 else 3
            gust = 92.0 if 3 <= hour <= 7 else 70.0
            wind = 55.0 if 3 <= hour <= 7 else 42.0
            prob = 85 if 2 <= hour <= 8 else 20
        else:
            temp = 2.0 + hour * 0.2
            app = temp - 3.0
            precip = 0.0
            snow = 0.0
            code = 3 if hour < 12 else 2
            gust = 42.0
            wind = 22.0
            prob = 10
        temperature.append(round(temp, 1))
        apparent.append(round(app, 1))
        precipitation.append(round(precip, 1))
        snowfall.append(round(snow, 1))
        weather_code.append(code)
        wind_speed.append(round(wind, 1))
        wind_gusts.append(round(gust, 1))
        precip_prob.append(prob)

    daily_times = [(start + timedelta(days=d)).strftime("%Y-%m-%d") for d in range(7)]
    return {
        "fixture_note": "SYNTHETIC offline test fixture - not real weather data.",
        "location": {
            "name": "Fixture City (synthetic)",
            "country": "Testland",
            "admin1": "Test Region",
            "timezone": "UTC",
            "latitude": 45.0,
            "longitude": 10.0,
        },
        "current": {
            "time": start.strftime("%Y-%m-%dT%H:%M"),
            "temperature_2m": 3.0,
            "apparent_temperature": -3.0,
            "relative_humidity_2m": 92,
            "is_day": 0,
            "precipitation": 3.0,
            "rain": 3.0,
            "showers": 0.0,
            "snowfall": 0.0,
            "weather_code": 66,
            "cloud_cover": 100,
            "pressure_msl": 998.0,
            "surface_pressure": 995.0,
            "wind_speed_10m": 30.0,
            "wind_direction_10m": 240,
            "wind_gusts_10m": 52.0,
            "visibility": 2500.0,
            "uv_index": 0.0,
        },
        "hourly": {
            "time": [stamp.strftime("%Y-%m-%dT%H:%M") for stamp in hours],
            "temperature_2m": temperature,
            "apparent_temperature": apparent,
            "precipitation_probability": precip_prob,
            "precipitation": precipitation,
            "snowfall": snowfall,
            "weather_code": weather_code,
            "wind_speed_10m": wind_speed,
            "wind_gusts_10m": wind_gusts,
            "cape": [0.0] * 168,
        },
        "daily": {
            "time": daily_times,
            "weather_code": [66, 75, 3, 3, 2, 2, 3],
            "temperature_2m_max": [4.0, 0.0, 6.0, 6.0, 5.0, 5.0, 6.0],
            "temperature_2m_min": [-2.0, -5.0, 1.0, 1.0, 0.0, 0.0, 1.0],
            "apparent_temperature_max": [0.0, -3.0, 3.0, 3.0, 2.0, 2.0, 3.0],
            "apparent_temperature_min": [-8.0, -12.0, -2.0, -2.0, -3.0, -3.0, -2.0],
            "precipitation_sum": [22.0, 11.0, 0.0, 0.0, 0.0, 0.0, 0.0],
            "snowfall_sum": [6.0, 12.0, 0.0, 0.0, 0.0, 0.0, 0.0],
        },
    }


def quiet_summer_payload() -> dict:
    """Synthetic calm, warm day used to test low-risk output."""
    start = datetime(2026, 7, 10, 9, 0)
    hours = [start + timedelta(hours=i) for i in range(168)]
    temps = [round(18.0 + 5.0 * ((i % 24 - 9) / 12.0), 1) for i in range(168)]
    return {
        "fixture_note": "SYNTHETIC offline test fixture - not real weather data.",
        "location": {"name": "Calm Town (synthetic)", "country": "Testland", "timezone": "UTC"},
        "current": {
            "time": start.strftime("%Y-%m-%dT%H:%M"),
            "temperature_2m": 20.0,
            "apparent_temperature": 20.0,
            "weather_code": 1,
            "wind_speed_10m": 8.0,
            "wind_gusts_10m": 14.0,
            "precipitation": 0.0,
        },
        "hourly": {
            "time": [stamp.strftime("%Y-%m-%dT%H:%M") for stamp in hours],
            "temperature_2m": temps,
            "apparent_temperature": temps,
            "precipitation": [0.0] * 168,
            "snowfall": [0.0] * 168,
            "weather_code": [1] * 168,
            "wind_speed_10m": [8.0] * 168,
            "wind_gusts_10m": [14.0] * 168,
        },
        "daily": {
            "time": [(start + timedelta(days=d)).strftime("%Y-%m-%d") for d in range(7)],
            "weather_code": [1] * 7,
            "temperature_2m_max": [24.0] * 7,
            "temperature_2m_min": [14.0] * 7,
            "apparent_temperature_max": [24.0] * 7,
            "apparent_temperature_min": [14.0] * 7,
            "precipitation_sum": [0.0] * 7,
            "snowfall_sum": [0.0] * 7,
        },
    }
