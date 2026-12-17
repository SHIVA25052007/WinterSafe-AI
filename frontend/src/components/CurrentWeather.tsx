import type { ReactNode } from 'react';
import type { LocationInfo, UnitSystem } from '../types';
import type { WeatherState } from '../hooks/useWeatherData';
import {
  formatHumidity,
  formatPercent,
  formatPrecip,
  formatPressure,
  formatRelativeUpdated,
  formatSnow,
  formatTemp,
  formatVisibility,
  formatWind,
  placeLabel,
  windDirectionLabel,
} from '../lib/format';
import { currentHourlyIndex, describeUsAqi, describeWeatherCode, getDailyPoints, isNightTime, windArrowRotation } from '../lib/weather';
import { WeatherIcon } from './WeatherIcon';
import {
  AlertIcon,
  CompassIcon,
  DropletIcon,
  EyeIcon,
  GaugeIcon,
  MapPinIcon,
  RefreshIcon,
  SnowflakeIcon,
  ThermometerIcon,
  UmbrellaIcon,
  WindIcon,
} from './Icons';

interface CurrentWeatherProps {
  location: LocationInfo;
  weather: WeatherState;
  units: UnitSystem;
  refreshing: boolean;
  onRefresh: () => void;
}

function MetricTile({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="surface-soft flex items-center gap-3 rounded-2xl px-3.5 py-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-400/12 text-sky-300">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-soft">{label}</span>
        <span className="block truncate text-sm font-semibold text-[color:var(--text)]">{value}</span>
        {sub && <span className="block truncate text-[11px] text-soft">{sub}</span>}
      </span>
    </div>
  );
}

function CurrentSkeleton() {
  return (
    <div className="card-pad" aria-busy="true" aria-label="Loading live weather">
      <div className="flex items-center justify-between gap-3">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton h-8 w-24 !rounded-xl" />
      </div>
      <div className="mt-6 flex items-center gap-5">
        <div className="skeleton h-24 w-24 !rounded-3xl" />
        <div className="flex-1 space-y-3">
          <div className="skeleton h-12 w-36" />
          <div className="skeleton h-4 w-48" />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="skeleton h-[62px] !rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function CurrentWeather({ location, weather, units, refreshing, onRefresh }: CurrentWeatherProps) {
  if (weather.status === 'loading') return <CurrentSkeleton />;

  if (weather.status === 'error' || !weather.forecast) {
    return (
      <div className="card-pad" role="alert">
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-500/15 text-rose-300">
            <AlertIcon size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-semibold text-[color:var(--text)]">Live weather couldn&apos;t be loaded</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{weather.error ?? 'Open-Meteo did not respond.'}</p>
            <p className="mt-2 text-xs text-soft">
              Forecasts come directly from the free Open-Meteo API in your browser — no key or account is needed. Check your internet connection and try again.
            </p>
            <button type="button" onClick={onRefresh} disabled={refreshing} className="btn btn-primary mt-4">
              <RefreshIcon size={16} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Retrying…' : 'Try again'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const forecast = weather.forecast;
  const current = forecast.current ?? {};
  const days = getDailyPoints(forecast);
  const today = days[0];
  const condition = describeWeatherCode(current.weather_code);
  const night = isNightTime(forecast);
  const hourly = forecast.hourly;
  const hourIndex = currentHourlyIndex(forecast);
  const todayPop = hourly?.precipitation_probability?.[hourIndex] ?? today?.precipitationProbability ?? null;
  const aqi = weather.airQuality?.us_aqi;
  const aqiInfo = describeUsAqi(aqi);
  const updatedLabel = weather.fetchedAt ? formatRelativeUpdated(weather.fetchedAt) : 'just now';
  const direction = windDirectionLabel(current.wind_direction_10m);

  return (
    <section className="card-pad" aria-label={`Current weather in ${location.name}`} data-testid="current-weather">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-soft">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          Live right now
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-soft sm:inline">Updated {updatedLabel}</span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="btn btn-ghost !px-3 !py-1.5 !text-xs"
            aria-label="Refresh weather and risk data"
          >
            <RefreshIcon size={14} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-muted">
            <MapPinIcon size={16} className="shrink-0 text-sky-300" />
            <span className="truncate font-medium">{placeLabel(location)}</span>
          </div>
          <div className="mt-3 flex items-end gap-4">
            <div className="relative shrink-0">
              <WeatherIcon code={current.weather_code} isNight={night} size={92} title={condition.label} className="weather-icon-lg" />
            </div>
            <div className="min-w-0">
              <div className="flex items-start gap-1">
                <span className="font-display text-[4.4rem] font-semibold leading-[0.9] tracking-tight text-[color:var(--text)] sm:text-[5rem]">
                  {formatTemp(current.temperature_2m, units)}
                </span>
              </div>
              <p className="mt-2 text-lg font-semibold text-[color:var(--text)]">{condition.label}</p>
              <p className="mt-0.5 text-sm text-muted">
                Feels like {formatTemp(current.apparent_temperature ?? current.temperature_2m, units)}
                <span className="mx-2 text-soft">·</span>
                H {formatTemp(today?.tempMax, units)} <span className="text-soft">/</span> L {formatTemp(today?.tempMin, units)}
              </p>
            </div>
          </div>
        </div>

        <div className="surface-soft max-w-xs flex-1 rounded-2xl px-4 py-3.5 sm:min-w-[240px]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">What this means</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{condition.advisory}</p>
          <p className="mt-2 text-xs text-soft">
            {current.time ? `Local observation ${current.time.replace('T', ' ')}` : 'Open-Meteo current conditions'}
            {forecast.timezone ? ` · ${forecast.timezone.replace(/_/g, ' ')}` : ''}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
        <MetricTile
          icon={<ThermometerIcon size={17} />}
          label="Feels like"
          value={formatTemp(current.apparent_temperature ?? current.temperature_2m, units)}
          sub={`Actual ${formatTemp(current.temperature_2m, units)}`}
        />
        <MetricTile
          icon={<WindIcon size={17} />}
          label="Wind"
          value={formatWind(current.wind_speed_10m, units)}
          sub={current.wind_gusts_10m ? `Gusts ${formatWind(current.wind_gusts_10m, units)}${direction ? ` · ${direction}` : ''}` : direction ? `From ${direction}` : undefined}
        />
        <MetricTile icon={<DropletIcon size={17} />} label="Humidity" value={formatHumidity(current.relative_humidity_2m)} sub={`Cloud cover ${formatPercent(current.cloud_cover)}`} />
        <MetricTile
          icon={<UmbrellaIcon size={17} />}
          label="Precipitation"
          value={formatPrecip(current.precipitation, units)}
          sub={`Chance now ${formatPercent(todayPop)}`}
        />
        <MetricTile icon={<SnowflakeIcon size={17} />} label="Snowfall now" value={formatSnow(current.snowfall, units)} sub={today?.snowfallSum != null ? `Today ${formatSnow(today.snowfallSum, units)}` : undefined} />
        <MetricTile icon={<EyeIcon size={17} />} label="Visibility" value={formatVisibility(current.visibility, units)} sub="Horizontal range" />
        <MetricTile icon={<GaugeIcon size={17} />} label="Pressure" value={formatPressure(current.pressure_msl)} sub={`UV index ${current.uv_index != null ? Math.round(current.uv_index) : '—'}`} />
        <MetricTile
          icon={<CompassIcon size={17} />}
          label="Wind direction"
          value={direction || '—'}
          sub={current.wind_direction_10m != null ? `${Math.round(windArrowRotation(current.wind_direction_10m))}° bearing` : undefined}
        />
      </div>

      <div className="surface-soft mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-400/12 text-sky-300">
            <EyeIcon size={17} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-soft">US Air Quality Index</p>
            <p className="text-sm font-semibold text-[color:var(--text)]">
              {aqi != null ? `${Math.round(aqi)} · ${aqiInfo.label}` : 'Air quality unavailable'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-soft">
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: aqiInfo.color }} />
          {aqi != null && weather.airQuality?.pm2_5 != null ? `PM2.5 ${Math.round(weather.airQuality.pm2_5)} µg/m³ · ` : ''}
          Non-blocking add-on; the risk engine does not use AQI.
        </div>
      </div>
    </section>
  );
}
