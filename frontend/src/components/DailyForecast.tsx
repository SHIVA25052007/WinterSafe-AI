import type { OpenMeteoForecast, UnitSystem } from '../types';
import { formatDayLabel, formatPercent, formatPrecip, formatSnow, formatTemp, formatWind } from '../lib/format';
import { describeWeatherCode, getDailyPoints } from '../lib/weather';
import { WeatherIcon } from './WeatherIcon';
import { DropletIcon, SnowflakeIcon, WindIcon } from './Icons';

interface DailyForecastProps {
  forecast: OpenMeteoForecast;
  units: UnitSystem;
}

/** 7-day outlook table with scaled temperature range bars. */
export function DailyForecast({ forecast, units }: DailyForecastProps) {
  const days = getDailyPoints(forecast).slice(0, 7);
  if (days.length === 0) {
    return <p className="text-sm text-muted">Daily forecast data is not available for this location.</p>;
  }
  const allTemps = days.flatMap((day) => [day.tempMin, day.tempMax]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const weekMin = allTemps.length > 0 ? Math.min(...allTemps) : -10;
  const weekMax = allTemps.length > 0 ? Math.max(...allTemps) : 30;
  const span = Math.max(1, weekMax - weekMin);

  return (
    <div className="divide-y divide-[color:var(--border)]" role="list" aria-label="7-day forecast">
      {days.map((day, index) => {
        const condition = describeWeatherCode(day.weatherCode);
        const min = day.tempMin ?? weekMin;
        const max = day.tempMax ?? weekMax;
        const left = ((Math.min(min, max) - weekMin) / span) * 100;
        const width = Math.max(6, ((Math.max(min, max) - Math.min(min, max)) / span) * 100);
        return (
          <div key={day.date} role="listitem" className="grid grid-cols-[76px_44px_1fr_auto] items-center gap-3 py-3 sm:grid-cols-[110px_52px_minmax(120px,1.2fr)_minmax(140px,1fr)_auto]">
            <div>
              <p className="text-sm font-semibold text-[color:var(--text)]">{index === 0 ? 'Today' : index === 1 ? 'Tomorrow' : formatDayLabel(day.date)}</p>
              <p className="text-[11px] text-soft">{formatDayLabel(day.date, { withDate: true })}</p>
            </div>
            <div className="flex justify-center">
              <WeatherIcon code={day.weatherCode} size={38} title={condition.label} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[color:var(--text)]">{condition.label}</p>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--surface-hover)]" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400"
                  style={{ marginLeft: `${left}%`, width: `${Math.min(100 - left, width)}%` }}
                />
              </div>
            </div>
            <div className="hidden flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted sm:flex">
              <span className="inline-flex items-center gap-1" title="Chance of precipitation">
                <DropletIcon size={12} className="text-sky-400" />
                {formatPercent(day.precipitationProbability)}
              </span>
              {day.precipitationSum != null && day.precipitationSum > 0 && <span title="Total precipitation">{formatPrecip(day.precipitationSum, units)}</span>}
              {day.snowfallSum != null && day.snowfallSum > 0 && (
                <span className="inline-flex items-center gap-1 font-semibold text-sky-200" title="Snowfall total">
                  <SnowflakeIcon size={12} />
                  {formatSnow(day.snowfallSum, units)}
                </span>
              )}
              {day.windMax != null && (
                <span className="hidden items-center gap-1 md:inline-flex" title="Max wind">
                  <WindIcon size={12} className="text-sky-300/80" />
                  {formatWind(day.windMax, units)}
                </span>
              )}
            </div>
            <div className="flex min-w-[74px] items-center justify-end gap-2 font-display text-sm font-semibold">
              <span className="text-soft">{formatTemp(day.tempMin, units)}</span>
              <span className="text-[color:var(--text)]">{formatTemp(day.tempMax, units)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
