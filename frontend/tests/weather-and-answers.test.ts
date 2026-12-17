import { describe, expect, it } from 'vitest';
import type { OpenMeteoForecast } from '../src/types';
import { formatTemp, formatWind, haversineKm } from '../src/lib/format';
import { buildRiskPayload, describeUsAqi, describeWeatherCode, getDailyPoints, getHourlyPoints, isNightTime } from '../src/lib/weather';
import { composeAnswer, composeGreeting, composeWeatherNow } from '../src/assistant/answers';
import type { QuestionPlan } from '../src/assistant/nlu';
import { DEFAULT_LOCATION } from '../src/lib/samples';

const forecast: OpenMeteoForecast = {
  latitude: 51.5072,
  longitude: -0.1276,
  timezone: 'Europe/London',
  current: {
    time: '2026-12-17T10:00',
    is_day: 1,
    temperature_2m: 8.4,
    apparent_temperature: 6.7,
    weather_code: 61,
    wind_speed_10m: 18,
    relative_humidity_2m: 79,
  },
  hourly: {
    time: ['2026-12-17T10:00', '2026-12-17T11:00'],
    temperature_2m: [8.4, 8.1],
    weather_code: [61, 63],
    precipitation_probability: [60, 75],
  },
  daily: {
    time: ['2026-12-17', '2026-12-18'],
    temperature_2m_max: [10, 9],
    temperature_2m_min: [5, 4],
    precipitation_probability_max: [70, 90],
    precipitation_sum: [2.4, 5.6],
    snowfall_sum: [0, 0],
  },
};

const plan = (intent: QuestionPlan['intent'], when: QuestionPlan['when'] = 'today', lang: QuestionPlan['lang'] = 'en'): QuestionPlan => ({
  intent,
  when,
  lang,
  city: null,
  cityQuery: null,
  languageWasDetected: false,
});

describe('live-weather formatting and normalization', () => {
  it('maps WMO codes and treats missing codes honestly', () => {
    expect(describeWeatherCode(61).category).toBe('rain');
    expect(describeWeatherCode(75).label).toBe('Heavy snowfall');
    expect(describeWeatherCode(null).label).toBe('Conditions unavailable');
    expect(describeWeatherCode(999).label).toBe('Unknown conditions');
  });

  it('normalizes hourly and daily forecast arrays without inventing fields', () => {
    expect(getHourlyPoints(forecast, 0, 2)).toHaveLength(2);
    expect(getHourlyPoints(forecast, 0, 2)[1]?.temperature).toBe(8.1);
    expect(getDailyPoints(forecast)[1]?.precipitationSum).toBe(5.6);
    expect(isNightTime(forecast)).toBe(false);
    expect(isNightTime({ ...forecast, current: { ...forecast.current, is_day: 0 } })).toBe(true);
  });

  it('clamps and rounds engine inputs to supported values', () => {
    const unusual: OpenMeteoForecast = {
      ...forecast,
      current: { ...forecast.current, temperature_2m: 120, relative_humidity_2m: 110.6, weather_code: 61.2, is_day: -2 },
      hourly: { ...forecast.hourly, temperature_2m: [120, -150], relative_humidity_2m: [120, -1], is_day: [1.7, -2] },
    };
    const payload = buildRiskPayload({ ...DEFAULT_LOCATION, name: '  Test Place  ' }, unusual) as {
      location: { name: string };
      current: Record<string, number>;
      hourly: Record<string, unknown>;
    };
    expect(payload.location.name).toBe('Test Place');
    expect(payload.current.temperature_2m).toBe(60);
    expect(payload.current.relative_humidity_2m).toBe(100);
    expect(payload.current.weather_code).toBe(61);
    expect(payload.current.is_day).toBe(0);
    expect(payload.hourly.temperature_2m).toEqual([60, -90]);
    expect(payload.hourly.relative_humidity_2m).toEqual([100, 0]);
    expect(payload.hourly.is_day).toEqual([1, 0]);
  });

  it('uses explicit units and safe AQI labels', () => {
    expect(formatTemp(0, 'metric')).toContain('0');
    expect(formatTemp(0, 'imperial')).toContain('32');
    expect(formatWind(10, 'imperial')).toContain('mph');
    expect(haversineKm(0, 0, 0, 1)).toBeGreaterThan(100);
    expect(describeUsAqi(42).label).toBe('Good');
    expect(describeUsAqi(undefined).category).toBe('unknown');
  });
});

describe('Nivara answer composer', () => {
  const data = { locationName: 'London', forecast, risk: null };

  it('answers temperature, now, rain, umbrella and snow from the forecast values', () => {
    expect(composeAnswer(plan('temperature'), data, 'metric')).toContain('8');
    expect(composeWeatherNow(plan('weather_now'), data, 'metric')).toContain('London');
    expect(composeAnswer(plan('rain', 'tomorrow'), data, 'metric')).toContain('90%');
    expect(composeAnswer(plan('umbrella', 'tomorrow'), data, 'metric')).toContain('umbrella');
    expect(composeAnswer(plan('snow', 'tomorrow'), data, 'metric').toLowerCase()).toContain('snow');
  });

  it('adds a clear risk-data caveat instead of making up travel guidance', () => {
    const reply = composeAnswer(plan('travel'), data, 'metric');
    expect(reply.toLowerCase()).toMatch(/risk|weather/);
    expect(reply.length).toBeGreaterThan(20);
  });

  it('asks for clarification on unknown intents and localizes the greeting', () => {
    expect(composeAnswer(plan('unknown'), data, 'metric')).toContain('?');
    expect(composeGreeting('hi')).toContain('नमस्ते');
  });

  it('returns a service error without forecast data', () => {
    expect(composeAnswer(plan('weather_now'), { ...data, forecast: null }, 'metric').length).toBeGreaterThan(10);
  });
});
