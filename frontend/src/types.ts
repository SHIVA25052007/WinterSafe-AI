export type UnitSystem = 'metric' | 'imperial';
export type ThemeName = 'dark' | 'light';
export type ViewName = 'overview' | 'dashboard';
export type RiskLevel = 'low' | 'moderate' | 'high' | 'severe';

export interface LocationInfo {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
}

export interface GeocodingResult {
  id?: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  timezone?: string;
  population?: number;
}

export interface HourlyData {
  time: string[];
  temperature_2m?: (number | null)[];
  relative_humidity_2m?: (number | null)[];
  apparent_temperature?: (number | null)[];
  precipitation_probability?: (number | null)[];
  precipitation?: (number | null)[];
  rain?: (number | null)[];
  showers?: (number | null)[];
  snowfall?: (number | null)[];
  weather_code?: (number | null)[];
  pressure_msl?: (number | null)[];
  cloud_cover?: (number | null)[];
  visibility?: (number | null)[];
  wind_speed_10m?: (number | null)[];
  wind_direction_10m?: (number | null)[];
  wind_gusts_10m?: (number | null)[];
  uv_index?: (number | null)[];
  is_day?: (number | null)[];
  cape?: (number | null)[];
}

export interface DailyData {
  time: string[];
  weather_code?: (number | null)[];
  temperature_2m_max?: (number | null)[];
  temperature_2m_min?: (number | null)[];
  apparent_temperature_max?: (number | null)[];
  apparent_temperature_min?: (number | null)[];
  sunrise?: string[];
  sunset?: string[];
  uv_index_max?: (number | null)[];
  precipitation_sum?: (number | null)[];
  rain_sum?: (number | null)[];
  showers_sum?: (number | null)[];
  snowfall_sum?: (number | null)[];
  precipitation_hours?: (number | null)[];
  precipitation_probability_max?: (number | null)[];
  wind_speed_10m_max?: (number | null)[];
  wind_gusts_10m_max?: (number | null)[];
  wind_direction_10m_dominant?: (number | null)[];
}

export interface CurrentData {
  time?: string;
  interval?: number;
  temperature_2m?: number | null;
  relative_humidity_2m?: number | null;
  apparent_temperature?: number | null;
  is_day?: number | null;
  precipitation?: number | null;
  rain?: number | null;
  showers?: number | null;
  snowfall?: number | null;
  weather_code?: number | null;
  cloud_cover?: number | null;
  pressure_msl?: number | null;
  surface_pressure?: number | null;
  wind_speed_10m?: number | null;
  wind_direction_10m?: number | null;
  wind_gusts_10m?: number | null;
  visibility?: number | null;
  uv_index?: number | null;
}

export interface OpenMeteoForecast {
  latitude: number;
  longitude: number;
  elevation?: number;
  timezone?: string;
  timezone_abbreviation?: string;
  utc_offset_seconds?: number;
  current: CurrentData;
  hourly: HourlyData;
  daily: DailyData;
}

export interface AirQualityData {
  time?: string;
  us_aqi?: number | null;
  european_aqi?: number | null;
  pm2_5?: number | null;
  pm10?: number | null;
  ozone?: number | null;
  nitrogen_dioxide?: number | null;
  sulphur_dioxide?: number | null;
  carbon_monoxide?: number | null;
}

export interface WeatherBundle {
  forecast: OpenMeteoForecast;
  airQuality: AirQualityData | null;
  fetchedAt: number;
}

export interface HazardAssessment {
  id: string;
  title: string;
  assessed: boolean;
  level: RiskLevel | null;
  score: number | null;
  triggered: boolean;
  headline: string;
  explanation: string;
  metrics: Record<string, unknown>;
  recommendations: string[];
  checklist: string[];
  emergency: string[];
}

export interface ChecklistItem {
  id: string;
  hazard: string;
  text: string;
}

export interface RiskAssessment {
  overall: {
    level: RiskLevel;
    label: string;
    score: number;
    primary_hazard: string;
    primary_hazard_title: string;
    hazard_counts: Record<RiskLevel, number>;
    assessed_hazards: number;
    not_assessed_hazards: string[];
  };
  summary: string;
  priority_actions: string[];
  hazards: HazardAssessment[];
  checklist: ChecklistItem[];
  emergency_guidance: string[];
  location: {
    name?: string | null;
    country?: string | null;
    admin1?: string | null;
    timezone?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
  data_gaps: { hazard: string; title: string; reason: string }[];
  engine: {
    name: string;
    version: string;
    method: string;
    uses_ai_model: boolean;
    thresholds_version: string;
    generated_at_utc: string;
  };
  disclaimer: string;
}

export interface EngineHealth {
  status: string;
  service: string;
  engine: string;
  version: string;
  method: string;
  uses_ai_model: boolean;
  thresholds_version: string;
  environment: string;
  sam_local_emulation: boolean;
  runtime: string;
  time_utc: string;
  routes: { method: string; path: string; description: string }[];
  disclaimer: string;
}

export interface ThresholdTier {
  level: RiskLevel;
  rule: string;
}

export interface ThresholdHazard {
  id: string;
  title: string;
  unit: string;
  window: string;
  summary: string;
  tiers: ThresholdTier[];
  note: string;
}

export interface ThresholdsInfo {
  engine: string;
  version: string;
  method: string;
  uses_ai_model: boolean;
  thresholds_version: string;
  service?: string;
  environment?: string;
  levels: { id: RiskLevel; label: string; rank: number; color: string; description: string }[];
  hazards: ThresholdHazard[];
  disclaimer: string;
  assumptions: string[];
}

export interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string; details?: { field?: string; message: string }[] };
  request_id?: string;
}
