import type { UnitSystem } from '../types';
import type { OpenMeteoForecast } from '../types';
import { formatPrecip, formatSnow, formatTemp, formatWind } from '../lib/format';
import { currentHourlyIndex, describeWeatherCode, getHourlyPoints } from '../lib/weather';
import { WeatherIcon } from './WeatherIcon';
import { DropletIcon, SnowflakeIcon, WindIcon } from './Icons';

interface HourlyForecastProps {
  forecast: OpenMeteoForecast;
  units: UnitSystem;
}

/** Scrollable next-24-hours strip using the live hourly forecast. */
export function HourlyForecast({ forecast, units }: HourlyForecastProps) {
  const start = currentHourlyIndex(forecast);
  const points = getHourlyPoints(forecast, start, 24);

  if (points.length === 0) {
    return <p className="text-sm text-muted">Hourly forecast data is not available for this location.</p>;
  }

  return (
    <div>
      <div className="no-scrollbar -mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-2" role="list" aria-label="Next 24 hours forecast">
        {points.map((point, index) => {
          const condition = describeWeatherCode(point.weatherCode);
          const hour = point.time.slice(11, 16);
          const isNow = index === 0;
          return (
            <div
              key={point.time}
              role="listitem"
              className={`w-[96px] shrink-0 snap-start rounded-2xl border px-2.5 py-3 text-center transition ${
                isNow
                  ? 'border-sky-400/45 bg-sky-400/10'
                  : 'border-[color:var(--border)] bg-[color:var(--surface-soft)] hover:border-[color:var(--border-strong)]'
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-soft">{isNow ? 'Now' : hour}</p>
              <div className="mt-1.5 flex justify-center">
                <WeatherIcon code={point.weatherCode} isNight={!point.isDay} size={38} title={condition.label} />
              </div>
              <p className="mt-1 font-display text-lg font-semibold leading-none text-[color:var(--text)]">{formatTemp(point.temperature, units)}</p>
              <p className="mt-1 truncate text-[10px] font-medium text-soft" title={condition.label}>
                {condition.short}
              </p>
              <div className="mt-2 space-y-1 text-[11px] text-muted">
                <p className="flex items-center justify-center gap-1" title="Precipitation probability">
                  <DropletIcon size={11} className="text-sky-400" />
                  {point.precipitationProbability != null ? `${Math.round(point.precipitationProbability)}%` : '—'}
                </p>
                <p className="flex items-center justify-center gap-1" title="Wind speed">
                  <WindIcon size={11} className="text-sky-300/80" />
                  {formatWind(point.windSpeed, units)}
                </p>
                {point.snowfall != null && point.snowfall > 0 ? (
                  <p className="flex items-center justify-center gap-1 font-semibold text-sky-200" title="Snowfall">
                    <SnowflakeIcon size={11} />
                    {formatSnow(point.snowfall, units)}
                  </p>
                ) : point.precipitation != null && point.precipitation > 0 ? (
                  <p className="flex items-center justify-center gap-1 text-[10px] text-soft" title="Precipitation amount">
                    {formatPrecip(point.precipitation, units)}
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
