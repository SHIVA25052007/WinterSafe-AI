import { useCallback, useRef, useState } from 'react';
import {
  ApiClientError,
  analyzeRisk,
  fetchAirQuality,
  fetchEngineHealth,
  fetchForecast,
  fetchThresholds,
} from '../lib/api';
import type {
  AirQualityData,
  EngineHealth,
  LocationInfo,
  OpenMeteoForecast,
  RiskAssessment,
  ThresholdsInfo,
} from '../types';

export interface LoadedWeather {
  location: LocationInfo;
  forecast: OpenMeteoForecast;
  airQuality: AirQualityData | null;
  risk: RiskAssessment | null;
  riskError: string | null;
  fetchedAt: number;
}

export type LoadResult =
  | { ok: true; data: LoadedWeather; requestId: number }
  | { ok: false; error: string; kind: 'weather' | 'aborted'; requestId: number };

export type WeatherStatus = 'loading' | 'ready' | 'error';
export type RiskStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface WeatherState {
  status: WeatherStatus;
  forecast: OpenMeteoForecast | null;
  airQuality: AirQualityData | null;
  error: string | null;
  fetchedAt: number | null;
}

export interface RiskState {
  status: RiskStatus;
  assessment: RiskAssessment | null;
  error: string | null;
}

export interface UseWeatherDataResult {
  location: LocationInfo;
  weather: WeatherState;
  risk: RiskState;
  health: EngineHealth | null;
  healthError: string | null;
  thresholds: ThresholdsInfo | null;
  thresholdsError: string | null;
  refreshHealth: () => Promise<void>;
  refreshThresholds: () => Promise<void>;
  loadLocation: (next: LocationInfo) => Promise<LoadResult>;
  refresh: () => Promise<LoadResult>;
  retryRisk: () => Promise<void>;
  ensureCurrent: () => Promise<LoadResult>;
}

const INITIAL_WEATHER: WeatherState = {
  status: 'loading',
  forecast: null,
  airQuality: null,
  error: null,
  fetchedAt: null,
};

const INITIAL_RISK: RiskState = { status: 'idle', assessment: null, error: null };

export function useWeatherData(initialLocation: LocationInfo): UseWeatherDataResult {
  const [location, setLocationState] = useState<LocationInfo>(initialLocation);
  const locationRef = useRef<LocationInfo>(initialLocation);
  const [weather, setWeatherState] = useState<WeatherState>(INITIAL_WEATHER);
  const weatherRef = useRef<WeatherState>(weather);
  const [risk, setRiskState] = useState<RiskState>(INITIAL_RISK);
  const riskRef = useRef<RiskState>(risk);

  const [health, setHealth] = useState<EngineHealth | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [thresholds, setThresholds] = useState<ThresholdsInfo | null>(null);
  const [thresholdsError, setThresholdsError] = useState<string | null>(null);

  const controllerRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);
  const inflightRef = useRef<{ seq: number; promise: Promise<LoadResult> } | null>(null);

  const updateWeather = useCallback((next: WeatherState) => {
    weatherRef.current = next;
    setWeatherState(next);
  }, []);

  const updateRisk = useCallback((next: RiskState) => {
    riskRef.current = next;
    setRiskState(next);
  }, []);

  const updateLocation = useCallback((next: LocationInfo) => {
    locationRef.current = next;
    setLocationState(next);
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await fetchEngineHealth();
      setHealth(data);
      setHealthError(null);
    } catch (error) {
      setHealthError(error instanceof Error ? error.message : 'Risk engine health check failed.');
    }
  }, []);

  const refreshThresholds = useCallback(async () => {
    try {
      const data = await fetchThresholds();
      setThresholds(data);
      setThresholdsError(null);
    } catch (error) {
      setThresholdsError(error instanceof Error ? error.message : 'Threshold guide unavailable.');
    }
  }, []);

  const loadLocation = useCallback(
    (next: LocationInfo): Promise<LoadResult> => {
      const seq = requestSeqRef.current + 1;
      requestSeqRef.current = seq;
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      const target: LocationInfo = {
        name: next.name.trim() || 'Selected location',
        latitude: next.latitude,
        longitude: next.longitude,
        country: next.country,
        admin1: next.admin1,
        timezone: next.timezone,
      };

      updateLocation(target);
      updateWeather({ status: 'loading', forecast: null, airQuality: null, error: null, fetchedAt: null });
      updateRisk({ status: 'loading', assessment: null, error: null });

      const promise = (async (): Promise<LoadResult> => {
        try {
          const forecast = await fetchForecast(target, controller.signal);
          if (seq !== requestSeqRef.current) {
            return { ok: false, error: 'Request superseded.', kind: 'aborted', requestId: seq };
          }
          const fetchedAt = Date.now();
          updateWeather({ status: 'ready', forecast, airQuality: null, error: null, fetchedAt });
          updateRisk({ status: 'loading', assessment: null, error: null });

          // Air quality is a non-blocking enhancement; risk analysis runs straight away.
          let aqSettled: AirQualityData | null = null;
          const aqPromise = fetchAirQuality(target, controller.signal).then((aq) => {
            aqSettled = aq;
            if (aq && seq === requestSeqRef.current && weatherRef.current.forecast === forecast) {
              updateWeather({ ...weatherRef.current, airQuality: aq });
            }
          });

          let assessment: RiskAssessment | null = null;
          let riskError: string | null = null;
          try {
            assessment = await analyzeRisk(target, forecast, controller.signal);
          } catch (error) {
            if (error instanceof ApiClientError && error.kind === 'aborted') {
              return { ok: false, error: 'Request cancelled.', kind: 'aborted', requestId: seq };
            }
            riskError = error instanceof Error ? error.message : 'The WinterSafe risk engine is unavailable.';
          }

          if (seq !== requestSeqRef.current) {
            return { ok: false, error: 'Request superseded.', kind: 'aborted', requestId: seq };
          }

          if (assessment) updateRisk({ status: 'ready', assessment, error: null });
          else updateRisk({ status: 'error', assessment: null, error: riskError });

          // Give a very fast air-quality response a moment to land so the first
          // render of the answer/dashboard can include it without blocking on slow networks.
          await Promise.race([aqPromise, new Promise((resolve) => setTimeout(resolve, 350))]);
          if (seq !== requestSeqRef.current) {
            return { ok: false, error: 'Request superseded.', kind: 'aborted', requestId: seq };
          }

          return {
            ok: true,
            requestId: seq,
            data: {
              location: target,
              forecast,
              airQuality: aqSettled ?? weatherRef.current.airQuality,
              risk: assessment,
              riskError,
              fetchedAt,
            },
          };
        } catch (error) {
          if (seq !== requestSeqRef.current || (error instanceof ApiClientError && error.kind === 'aborted')) {
            return { ok: false, error: 'Request cancelled.', kind: 'aborted', requestId: seq };
          }
          const message = error instanceof Error ? error.message : 'Could not load the live forecast.';
          updateWeather({ status: 'error', forecast: null, airQuality: null, error: message, fetchedAt: null });
          updateRisk({ status: 'idle', assessment: null, error: null });
          return { ok: false, error: message, kind: 'weather', requestId: seq };
        }
      })();

      inflightRef.current = { seq, promise };
      return promise;
    },
    [updateLocation, updateRisk, updateWeather],
  );

  const refresh = useCallback((): Promise<LoadResult> => loadLocation(locationRef.current), [loadLocation]);

  const retryRisk = useCallback(async (): Promise<void> => {
    const forecast = weatherRef.current.forecast;
    const target = locationRef.current;
    if (!forecast) {
      await refresh();
      return;
    }
    const seq = requestSeqRef.current;
    updateRisk({ status: 'loading', assessment: null, error: null });
    try {
      const assessment = await analyzeRisk(target, forecast, controllerRef.current?.signal);
      if (seq !== requestSeqRef.current) return;
      updateRisk({ status: 'ready', assessment, error: null });
      setHealthError(null);
      void refreshHealth();
    } catch (error) {
      if (error instanceof ApiClientError && error.kind === 'aborted') return;
      if (seq !== requestSeqRef.current) return;
      updateRisk({
        status: 'error',
        assessment: null,
        error: error instanceof Error ? error.message : 'The WinterSafe risk engine is unavailable.',
      });
    }
  }, [refresh, refreshHealth, updateRisk]);

  const ensureCurrent = useCallback(async (): Promise<LoadResult> => {
    const inflight = inflightRef.current;
    if (inflight && inflight.seq === requestSeqRef.current) {
      const result = await inflight.promise;
      if (result.requestId !== requestSeqRef.current) {
        // A newer request took over while we were waiting; use its result instead.
        const latest = inflightRef.current;
        if (latest) {
          const latestResult = await latest.promise;
          if (latestResult.ok || latestResult.kind !== 'aborted') return latestResult;
        }
        return loadLocation(locationRef.current);
      }
      if (result.ok) {
        const currentRisk = riskRef.current;
        if (currentRisk.status === 'ready' && currentRisk.assessment && !result.data.risk) {
          return { ...result, data: { ...result.data, risk: currentRisk.assessment, riskError: null } };
        }
        return result;
      }
      if (result.kind === 'aborted') return loadLocation(locationRef.current);
      return result;
    }
    return loadLocation(locationRef.current);
  }, [loadLocation]);

  return {
    location,
    weather,
    risk,
    health,
    healthError,
    thresholds,
    thresholdsError,
    refreshHealth,
    refreshThresholds,
    loadLocation,
    refresh,
    retryRisk,
    ensureCurrent,
  };
}
