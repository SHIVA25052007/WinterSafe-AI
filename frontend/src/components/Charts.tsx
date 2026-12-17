import { useMemo, useState, type ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { OpenMeteoForecast, UnitSystem } from '../types';
import {
  formatHourLabel,
  formatTemp,
  precipUnitLabel,
  snowUnitLabel,
  tempUnitLabel,
  windUnitLabel,
} from '../lib/format';
import { currentHourlyIndex, getHourlyPoints } from '../lib/weather';
import { ActivityIcon, DropletIcon, SnowflakeIcon, WindIcon } from './Icons';

type MetricKey = 'temperature' | 'rain' | 'wind' | 'snow';

interface MetricDef {
  key: MetricKey;
  label: string;
  icon: ReactNode;
}

const METRICS: MetricDef[] = [
  { key: 'temperature', label: 'Temperature', icon: <ActivityIcon size={14} /> },
  { key: 'rain', label: 'Rain', icon: <DropletIcon size={14} /> },
  { key: 'wind', label: 'Wind', icon: <WindIcon size={14} /> },
  { key: 'snow', label: 'Snow', icon: <SnowflakeIcon size={14} /> },
];

const AXIS_TICK = { fill: 'var(--text-soft)', fontSize: 11 };
const GRID_STROKE = 'rgba(125, 211, 252, 0.14)';

interface ChartsProps {
  forecast: OpenMeteoForecast;
  units: UnitSystem;
}

/** Interactive 48-hour outlook charts (Recharts) with a metric switcher. */
export function OutlookCharts({ forecast, units }: ChartsProps) {
  const [metric, setMetric] = useState<MetricKey>('temperature');

  const rows = useMemo(() => {
    const start = currentHourlyIndex(forecast);
    const points = getHourlyPoints(forecast, start, 48);
    const tempFactor = units === 'imperial' ? 9 / 5 : 1;
    const tempOffset = units === 'imperial' ? 32 : 0;
    const windFactor = units === 'imperial' ? 0.621371 : 1;
    const rainFactor = units === 'imperial' ? 1 / 25.4 : 1;
    const snowFactor = units === 'imperial' ? 1 / 2.54 : 1;
    return points.map((point) => ({
      label: formatHourLabel(point.time),
      fullTime: point.time.replace('T', ' '),
      temp: point.temperature != null ? Math.round((point.temperature * tempFactor + tempOffset) * 10) / 10 : null,
      feels: point.feelsLike != null ? Math.round((point.feelsLike * tempFactor + tempOffset) * 10) / 10 : null,
      prob: point.precipitationProbability != null ? Math.round(point.precipitationProbability) : 0,
      rain: point.precipitation != null ? Math.round(point.precipitation * rainFactor * 100) / 100 : 0,
      wind: point.windSpeed != null ? Math.round(point.windSpeed * windFactor * 10) / 10 : 0,
      gust: point.windGust != null ? Math.round(point.windGust * windFactor * 10) / 10 : 0,
      snow: point.snowfall != null ? Math.round(point.snowfall * snowFactor * 100) / 100 : 0,
    }));
  }, [forecast, units]);

  const stats = useMemo(() => {
    const pick = (key: 'temp' | 'prob' | 'rain' | 'wind' | 'gust' | 'snow') =>
      rows.map((row) => row[key]).filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
    const temps = pick('temp');
    const probs = pick('prob');
    const rain = pick('rain');
    const wind = pick('wind');
    const gust = pick('gust');
    const snow = pick('snow');
    return {
      tempMin: temps.length ? Math.min(...temps) : null,
      tempMax: temps.length ? Math.max(...temps) : null,
      maxProb: probs.length ? Math.max(...probs) : null,
      rainTotal: rain.reduce((sum, value) => sum + value, 0),
      windMax: wind.length ? Math.max(...wind) : null,
      gustMax: gust.length ? Math.max(...gust) : null,
      snowTotal: snow.reduce((sum, value) => sum + value, 0),
    };
  }, [rows]);

  if (rows.length === 0) {
    return <p className="text-sm text-muted">Hourly forecast data is not available for charts at this location.</p>;
  }

  const tooltipStyle = {
    backgroundColor: 'var(--surface-strong)',
    border: '1px solid var(--border-strong)',
    borderRadius: '14px',
    color: 'var(--text)',
    fontSize: '12px',
    boxShadow: 'var(--shadow-card)',
  };
  const tooltipLabelStyle = { color: 'var(--text)', fontWeight: 700, marginBottom: '4px' };
  const tooltipItemStyle = { color: 'var(--text-muted)', padding: 0 };

  const formatTooltipValue = (value: unknown, name: unknown): string => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return '—';
    const key = String(name);
    if (key === 'temp' || key === 'feels') return `${numeric}${tempUnitLabel(units)}`;
    if (key === 'prob') return `${numeric}%`;
    if (key === 'rain') return `${numeric} ${precipUnitLabel(units)}`;
    if (key === 'wind' || key === 'gust') return `${numeric} ${windUnitLabel(units)}`;
    if (key === 'snow') return `${numeric} ${snowUnitLabel(units)}`;
    return String(value);
  };

  const renderStats = () => {
    if (metric === 'temperature') {
      return (
        <>
          <span>High <strong className="text-[color:var(--text)]">{stats.tempMax != null ? `${stats.tempMax}${tempUnitLabel(units)}` : '—'}</strong></span>
          <span>Low <strong className="text-[color:var(--text)]">{stats.tempMin != null ? `${stats.tempMin}${tempUnitLabel(units)}` : '—'}</strong></span>
          <span>Feels-like line shows wind chill and humidity comfort.</span>
        </>
      );
    }
    if (metric === 'rain') {
      return (
        <>
          <span>Peak chance <strong className="text-[color:var(--text)]">{stats.maxProb != null ? `${stats.maxProb}%` : '—'}</strong></span>
          <span>Total precipitation <strong className="text-[color:var(--text)]">{`${stats.rainTotal.toFixed(stats.rainTotal > 0 && stats.rainTotal < 1 ? 2 : 1)} ${precipUnitLabel(units)}`}</strong></span>
          <span>Bars show hourly precipitation; the line shows probability.</span>
        </>
      );
    }
    if (metric === 'wind') {
      return (
        <>
          <span>Peak sustained <strong className="text-[color:var(--text)]">{stats.windMax != null ? `${stats.windMax} ${windUnitLabel(units)}` : '—'}</strong></span>
          <span>Peak gust <strong className="text-[color:var(--text)]">{stats.gustMax != null ? `${stats.gustMax} ${windUnitLabel(units)}` : '—'}</strong></span>
        </>
      );
    }
    return (
      <>
        <span>Total snowfall <strong className="text-[color:var(--text)]">{`${stats.snowTotal.toFixed(stats.snowTotal > 0 && stats.snowTotal < 1 ? 2 : 1)} ${snowUnitLabel(units)}`}</strong></span>
        <span>Hourly snowfall accumulation from Open-Meteo.</span>
      </>
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-[color:var(--text)]">48-hour outlook</h3>
          <p className="mt-0.5 text-xs text-muted">From now, hour by hour — switch metrics to see what drives each hazard.</p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chart metric">
          {METRICS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setMetric(item.key)}
              aria-pressed={metric === item.key}
              className="chip"
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 h-[300px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          {metric === 'temperature' ? (
            <AreaChart data={rows} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id="chart-temp-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.42} />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} interval={5} minTickGap={18} />
              <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={46} domain={['auto', 'auto']} tickFormatter={(value) => `${value}°`} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} formatter={formatTooltipValue} labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime ?? ''} />
              <Area type="monotone" dataKey="feels" name="feels" stroke="#818cf8" strokeWidth={1.6} strokeDasharray="4 4" fill="none" dot={false} connectNulls />
              <Area type="monotone" dataKey="temp" name="temp" stroke="#38bdf8" strokeWidth={2.6} fill="url(#chart-temp-fill)" dot={false} connectNulls />
            </AreaChart>
          ) : metric === 'rain' ? (
            <ComposedChart data={rows} margin={{ top: 8, right: 4, left: -14, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} interval={5} minTickGap={18} />
              <YAxis yAxisId="left" tick={AXIS_TICK} tickLine={false} axisLine={false} width={46} tickFormatter={(value) => `${value}`} />
              <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={AXIS_TICK} tickLine={false} axisLine={false} width={38} tickFormatter={(value) => `${value}%`} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} formatter={formatTooltipValue} labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime ?? ''} />
              <Bar yAxisId="left" dataKey="rain" name="rain" fill="#38bdf8" fillOpacity={0.65} radius={[4, 4, 0, 0]} maxBarSize={9} />
              <Line yAxisId="right" type="monotone" dataKey="prob" name="prob" stroke="#a5b4fc" strokeWidth={2.4} dot={false} />
            </ComposedChart>
          ) : metric === 'wind' ? (
            <AreaChart data={rows} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id="chart-wind-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#818cf8" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#818cf8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} interval={5} minTickGap={18} />
              <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={46} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} formatter={formatTooltipValue} labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime ?? ''} />
              <Area type="monotone" dataKey="gust" name="gust" stroke="#fbbf24" strokeWidth={1.8} strokeDasharray="4 4" fill="none" dot={false} />
              <Area type="monotone" dataKey="wind" name="wind" stroke="#818cf8" strokeWidth={2.6} fill="url(#chart-wind-fill)" dot={false} />
            </AreaChart>
          ) : (
            <ComposedChart data={rows} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} interval={5} minTickGap={18} />
              <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={46} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} formatter={formatTooltipValue} labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime ?? ''} />
              <Bar dataKey="snow" name="snow" fill="#7dd3fc" fillOpacity={0.8} radius={[4, 4, 0, 0]} maxBarSize={9} />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">{renderStats()}</div>
      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-soft">
        <DropletIcon size={12} className="text-sky-400" />
        Values are converted from Open-Meteo&apos;s metric API response to {units === 'imperial' ? 'imperial units (°F, mph, in)' : 'metric units (°C, km/h, mm)'} for display.
      </p>
      <div className="sr-only" aria-live="polite">
        {metric === 'temperature' && stats.tempMin != null && stats.tempMax != null
          ? `48-hour temperature outlook: high ${formatTemp(stats.tempMax, units)}, low ${formatTemp(stats.tempMin, units)}.`
          : metric === 'rain'
            ? `48-hour rain outlook: peak probability ${stats.maxProb ?? 0}%, total precipitation ${stats.rainTotal} ${precipUnitLabel(units)}.`
            : metric === 'wind'
              ? `48-hour wind outlook: peak sustained wind ${stats.windMax ?? 0}, peak gust ${stats.gustMax ?? 0} ${windUnitLabel(units)}.`
              : `48-hour snow outlook: total snowfall ${stats.snowTotal} ${snowUnitLabel(units)}.`}
      </div>
    </div>
  );
}
