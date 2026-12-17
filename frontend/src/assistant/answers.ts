import type { OpenMeteoForecast, RiskAssessment, RiskLevel, UnitSystem } from '../types';
import { formatPrecip, formatSnow, formatTemp } from '../lib/format';
import { describeWeatherCode, getDailyPoints, type WeatherCategory } from '../lib/weather';
import { getTemplates, fillTemplate, type ConditionKey } from './templates';
import { getUiStrings } from './ui';
import type { LangCode } from './languages';
import type { Intent, QuestionPlan, TimeWindow } from './nlu';

export interface AnswerData {
  locationName: string;
  forecast: OpenMeteoForecast | null;
  risk: RiskAssessment | null;
  riskError?: string | null;
}

const CONDITION_KEYS: Record<WeatherCategory, ConditionKey> = {
  clear: 'clear',
  partly: 'partly',
  cloudy: 'cloudy',
  fog: 'fog',
  drizzle: 'drizzle',
  rain: 'rain',
  freezing: 'freezing',
  snow: 'snow',
  showers: 'rain',
  thunder: 'thunder',
  hail: 'thunder',
};

const LEVEL_RANK: Record<RiskLevel, number> = { low: 0, moderate: 1, high: 2, severe: 3 };

function localizedConditionKey(code: number | null | undefined): ConditionKey {
  return CONDITION_KEYS[describeWeatherCode(code).category];
}

function activeHazards(risk: RiskAssessment) {
  return risk.hazards
    .filter((h) => h.assessed && h.triggered && h.level && h.level !== 'low')
    .sort((a, b) => {
      const diff = LEVEL_RANK[(b.level ?? 'low') as RiskLevel] - LEVEL_RANK[(a.level ?? 'low') as RiskLevel];
      return diff !== 0 ? diff : (b.score ?? 0) - (a.score ?? 0);
    });
}

function hazardNames(risk: RiskAssessment, lang: LangCode): string[] {
  const templates = getTemplates(lang);
  const names = activeHazards(risk).map((h) => templates.hazards[h.id] ?? h.title);
  if (names.length === 0 && risk.overall.level !== 'low') {
    const primary = risk.overall.primary_hazard;
    names.push(templates.hazards[primary] ?? risk.overall.primary_hazard_title ?? risk.overall.primary_hazard);
  }
  return names;
}

export interface WeatherVars {
  city: string;
  temp: string;
  feels: string;
  condition: string;
  low: string;
  high: string;
}

function baseWeatherVars(plan: QuestionPlan, data: AnswerData, units: UnitSystem) {
  const templates = getTemplates(plan.lang);
  const forecast = data.forecast;
  const current = forecast?.current ?? {};
  const days = forecast ? getDailyPoints(forecast) : [];
  const today = days[0];
  const temp = formatTemp(current.temperature_2m, units);
  const feels = formatTemp(current.apparent_temperature ?? current.temperature_2m, units);
  const low = formatTemp(today?.tempMin, units);
  const high = formatTemp(today?.tempMax, units);
  const conditionKey = localizedConditionKey(current.weather_code);
  const vars: WeatherVars = {
    city: data.locationName,
    temp,
    feels,
    condition: templates.conditions[conditionKey],
    low,
    high,
  };
  return { templates, forecast, current, days, today, vars };
}

function riskSentence(risk: RiskAssessment, lang: LangCode): string {
  const templates = getTemplates(lang);
  const level = risk.overall.level;
  const levelLabel = templates.levels[level] ?? risk.overall.label;
  if (level === 'low') return templates.riskLineLow;
  const hazards = hazardNames(risk, lang);
  const hazardsText = hazards.length > 0 ? hazards.slice(0, 2).join(` ${templates.andWord} `) : templates.noHazard;
  return fillTemplate(templates.riskLine, { level: levelLabel, hazards: hazardsText });
}

/** Key weather facts shared by "explain" and weather answers. */
export function composeWeatherNow(plan: QuestionPlan, data: AnswerData, units: UnitSystem): string {
  const { templates, vars } = baseWeatherVars(plan, data, units);
  return fillTemplate(templates.weatherNow, { ...vars });
}

export function composeGreeting(lang: LangCode): string {
  return getUiStrings(lang).greeting;
}

/**
 * Compose Nivara's reply from live weather + the local rule-engine result.
 * Never invents data: if the forecast is missing a service error is returned,
 * and if the risk engine failed, risk claims are omitted or clearly caveated.
 */
export function composeAnswer(plan: QuestionPlan, data: AnswerData, units: UnitSystem): string {
  const { templates, days, today, vars } = baseWeatherVars(plan, data, units);
  const risk = data.risk && data.risk.overall ? data.risk : null;

  if (plan.intent === 'unknown') return templates.askClarify;
  if (!data.forecast) return templates.serviceError;

  const dayIndex = plan.when === 'tomorrow' ? 1 : 0;
  const day = days[dayIndex] ?? today;
  const when = plan.when === 'tomorrow' ? templates.whenTomorrow : templates.whenToday;
  const prob = day?.precipitationProbability ?? 0;
  const rainAmount = day?.precipitationSum ?? 0;
  const snowAmount = day?.snowfallSum ?? 0;

  const composeRain = (): string => {
    const likely = prob >= 55 || rainAmount >= 3;
    const unlikely = prob < 30 && rainAmount < 1;
    const template = likely ? templates.rainYes : unlikely ? templates.rainNo : templates.rainMaybe;
    return fillTemplate(template, {
      city: vars.city,
      when,
      prob: String(Math.round(prob)),
      amount: formatPrecip(rainAmount, units),
    });
  };

  const composeSnow = (): string => {
    const likely = snowAmount >= 0.5 || (snowAmount >= 0.2 && prob >= 40);
    const unlikely = snowAmount < 0.1 && prob < 35;
    const template = likely ? templates.snowYes : unlikely ? templates.snowNo : templates.snowMaybe;
    return fillTemplate(template, {
      city: vars.city,
      when,
      prob: String(Math.round(prob)),
      amount: formatSnow(snowAmount, units),
    });
  };

  switch (plan.intent) {
    case 'temperature':
      return fillTemplate(templates.tempAnswer, { city: vars.city, temp: vars.temp, feels: vars.feels });
    case 'rain':
    case 'umbrella':
      return composeRain();
    case 'snow':
      return composeSnow();
    case 'travel': {
      if (!risk) return `${templates.riskUnavailable} ${fillTemplate(templates.weatherNow, { ...vars })}`;
      const level = risk.overall.level;
      const hazardsText = hazardNames(risk, plan.lang).slice(0, 2).join(` ${templates.andWord} `) || templates.noHazard;
      const template =
        level === 'severe'
          ? templates.travelSevere
          : level === 'high'
            ? templates.travelHigh
            : level === 'moderate'
              ? templates.travelModerate
              : templates.travelLow;
      return fillTemplate(template, { city: vars.city, hazards: hazardsText });
    }
    case 'safety': {
      if (!risk) return `${templates.riskUnavailable} ${fillTemplate(templates.weatherNow, { ...vars })}`;
      const level = risk.overall.level;
      const hazards = activeHazards(risk);
      const hazardsText = hazardNames(risk, plan.lang).slice(0, 2).join(` ${templates.andWord} `) || templates.noHazard;
      const intro =
        level === 'low'
          ? fillTemplate(templates.safetyIntroLow, { city: vars.city })
          : fillTemplate(templates.safetyIntro, {
              city: vars.city,
              level: templates.levels[level],
              hazards: hazardsText,
            });
      const advices: string[] = [];
      for (const hazard of hazards) {
        const advice = templates.hazardAdvice[hazard.id];
        if (advice && !advices.includes(advice)) advices.push(advice);
        if (advices.length >= 2) break;
      }
      const fallbackAdvice = templates.hazardAdvice.none;
      if (advices.length === 0) advices.push(fallbackAdvice);
      if (advices.length === 1 && advices[0] !== fallbackAdvice) advices.push(fallbackAdvice);
      const body = fillTemplate(templates.safetyBody, {
        advice1: advices[0] ?? fallbackAdvice,
        advice2: advices[1] ?? '',
      }).trim();
      return `${intro} ${body} ${templates.safetyOutro}`;
    }
    case 'explain': {
      const now = fillTemplate(templates.weatherNow, { ...vars });
      const extra = fillTemplate(templates.explainExtra, { prob: String(Math.round(prob)) });
      const riskPart = risk ? riskSentence(risk, plan.lang) : templates.riskUnavailable;
      return `${now} ${extra} ${riskPart}`;
    }
    case 'weather_now':
    default: {
      const now = fillTemplate(templates.weatherNow, { ...vars });
      const riskPart = risk ? riskSentence(risk, plan.lang) : templates.riskUnavailable;
      return `${now} ${riskPart}`;
    }
  }
}

export type FixedReplyKind = 'askClarify' | 'serviceError' | 'riskUnavailable' | 'askCity';

export function composeFixedReply(lang: LangCode, kind: FixedReplyKind): string {
  return getTemplates(lang)[kind];
}

export function composeCityNotFound(lang: LangCode, query: string): string {
  return fillTemplate(getTemplates(lang).cityNotFound, { city: query });
}

/** Short weather sentence used in tests and by callers that need raw facts. */
export function forecastSummaryFacts(data: AnswerData, units: UnitSystem) {
  const forecast = data.forecast;
  const current = forecast?.current;
  const days = forecast ? getDailyPoints(forecast) : [];
  return {
    temperature: formatTemp(current?.temperature_2m, units),
    feelsLike: formatTemp(current?.apparent_temperature ?? current?.temperature_2m, units),
    high: formatTemp(days[0]?.tempMax, units),
    low: formatTemp(days[0]?.tempMin, units),
    precipitationProbability: days[0]?.precipitationProbability ?? null,
    precipitationSum: days[0]?.precipitationSum ?? null,
    snowfallSum: days[0]?.snowfallSum ?? null,
  };
}

export type { Intent, TimeWindow };
