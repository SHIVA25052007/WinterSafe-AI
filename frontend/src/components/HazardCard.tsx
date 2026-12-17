import { useState, type ReactNode } from 'react';
import type { HazardAssessment, RiskLevel, UnitSystem } from '../types';
import { formatPercent, formatPrecip, formatSnow, formatTemp, formatWind, LEVEL_LABELS, LEVEL_STYLES } from '../lib/format';
import {
  AlertIcon,
  CheckIcon,
  ChevronDownIcon,
  DropletIcon,
  HeartIcon,
  ShieldIcon,
  SnowflakeIcon,
  SunIcon,
  ThermometerIcon,
  UmbrellaIcon,
  WindIcon,
} from './Icons';

function hazardIcon(id: string): ReactNode {
  switch (id) {
    case 'temperature_swing':
      return <ThermometerIcon size={18} />;
    case 'extreme_cold':
    case 'snowfall':
      return <SnowflakeIcon size={18} />;
    case 'extreme_heat':
      return <SunIcon size={18} />;
    case 'heavy_rain':
    case 'flood_runoff':
      return id === 'heavy_rain' ? <UmbrellaIcon size={18} /> : <DropletIcon size={18} />;
    case 'wind':
      return <WindIcon size={18} />;
    case 'thunderstorm':
      return <AlertIcon size={18} />;
    default:
      return <ShieldIcon size={18} />;
  }
}

function humanizeKey(key: string): { label: string; unit: string } {
  const units: Record<string, string> = {
    c: '°C',
    kmh: 'km/h',
    mm: 'mm',
    cm: 'cm',
    pct: '%',
    h: 'h',
    hrs: 'h',
    hours: 'h',
    days: 'days',
    day: 'day',
    kt: 'kn',
  };
  const parts = key.split('_');
  let unit = '';
  const last = parts[parts.length - 1];
  if (parts.length > 1 && units[last]) {
    unit = units[last];
    parts.pop();
  }
  const words = parts.map((part) => {
    if (/^\d+$/.test(part)) return part;
    if (part === '24h') return '24h';
    if (part === '72h') return '72h';
    return part.replace(/([a-z])(\d)/g, '$1 $2');
  });
  const label = words.join(' ');
  return { label: label.charAt(0).toUpperCase() + label.slice(1), unit };
}

function formatMetricValue(key: string, value: unknown, units: UnitSystem): string {
  if (value === null || value === undefined) return 'Not available';
  if (Array.isArray(value)) {
    return value.length === 0 ? 'None' : value.map((item) => String(item)).join(', ');
  }
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    if (/(^|_)c$/.test(key) && /temperature|change|min|max|feels|apparent|dew/.test(key)) return formatTemp(value, units, 1);
    if (key.endsWith('_kmh')) return formatWind(value, units, 0);
    if (key.endsWith('_mm')) return formatPrecip(value, units, 1);
    if (key.endsWith('_cm')) return formatSnow(value, units, 1);
    if (key.endsWith('_pct')) return formatPercent(value, 0);
    return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
  }
  return String(value);
}

interface HazardCardProps {
  hazard: HazardAssessment;
  units: UnitSystem;
  defaultOpen?: boolean;
}

export function HazardCard({ hazard, units, defaultOpen = false }: HazardCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = `hazard-panel-${hazard.id}`;
  const buttonId = `hazard-button-${hazard.id}`;

  if (!hazard.assessed) {
    return (
      <article className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-soft)]/60 p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-500/10 text-soft">{hazardIcon(hazard.id)}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base font-semibold text-[color:var(--text)]">{hazard.title}</h3>
              <span className="rounded-full border border-[color:var(--border)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-soft">
                Not assessed
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{hazard.explanation || hazard.headline || 'The forecast did not include enough data to assess this hazard.'}</p>
          </div>
        </div>
      </article>
    );
  }

  const level = (hazard.level ?? 'low') as RiskLevel;
  const style = LEVEL_STYLES[level];
  const score = Math.max(0, Math.min(100, hazard.score ?? 0));
  const metricEntries = Object.entries(hazard.metrics ?? {}).filter(([, value]) => value !== null && value !== undefined && value !== '');

  return (
    <article
      className={`overflow-hidden rounded-2xl border transition ${open ? 'border-[color:var(--border-strong)] bg-[color:var(--surface-soft)]' : 'border-[color:var(--border)] bg-[color:var(--surface-soft)]/55'}`}
      data-testid={`hazard-${hazard.id}`}
    >
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-[color:var(--surface-hover)]/50"
      >
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${style.bg} ${style.text} ${style.border}`}>
          {hazardIcon(hazard.id)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-display text-base font-semibold text-[color:var(--text)]">{hazard.title}</span>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${style.bg} ${style.text} ${style.border}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
              {LEVEL_LABELS[level]}
            </span>
            {hazard.triggered && (
              <span className="rounded-full bg-[color:var(--surface-hover)] px-2 py-0.5 text-[10px] font-semibold text-muted">Threshold reached</span>
            )}
          </span>
          <span className="mt-1 block truncate text-sm text-muted">{hazard.headline}</span>
        </span>
        <span className="hidden w-24 shrink-0 sm:block">
          <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-soft">
            <span>Score</span>
            <span className="font-mono text-[color:var(--text)]">{Math.round(score)}</span>
          </span>
          <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--surface-hover)]">
            <span className="block h-full rounded-full" style={{ width: `${score}%`, backgroundColor: style.hex }} />
          </span>
        </span>
        <ChevronDownIcon size={18} className={`shrink-0 text-soft transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div id={panelId} role="region" aria-labelledby={buttonId} className="border-t border-[color:var(--border)] px-4 pb-4 pt-4">
          <div className="sm:hidden">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-soft">
              <span>Hazard score</span>
              <span className="font-mono text-[color:var(--text)]">{Math.round(score)} / 100</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--surface-hover)]">
              <div className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: style.hex }} />
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-muted sm:mt-0">{hazard.explanation}</p>

          {metricEntries.length > 0 && (
            <div className="mt-4">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Measured inputs</h4>
              <dl className="mt-2 flex flex-wrap gap-2">
                {metricEntries.map(([key, value]) => {
                  const { label, unit } = humanizeKey(key);
                  const display = formatMetricValue(key, value, units);
                  const isFormattedTemp = /(^|_)c$/.test(key) && /temperature|change|min|max|feels|apparent|dew/.test(key);
                  return (
                    <div key={key} className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/35 px-3 py-2">
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-soft">
                        {label}
                        {unit && !isFormattedTemp ? ` (${unit})` : ''}
                      </dt>
                      <dd className="mt-0.5 font-mono text-sm font-medium text-[color:var(--text)]">{display}</dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {hazard.recommendations.length > 0 && (
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-300">Recommended actions</h4>
                <ul className="mt-2 space-y-2">
                  {hazard.recommendations.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm leading-snug text-muted">
                      <CheckIcon size={15} className="mt-0.5 shrink-0 text-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {hazard.emergency.length > 0 && (
              <div>
                <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300">
                  <HeartIcon size={13} />
                  If conditions worsen
                </h4>
                <ul className="mt-2 space-y-2">
                  {hazard.emergency.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm leading-snug text-muted">
                      <AlertIcon size={14} className="mt-0.5 shrink-0 text-amber-300" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
