import type { LocationInfo, UnitSystem } from '../types';
import type { RiskState, WeatherState } from '../hooks/useWeatherData';
import { formatTemp, LEVEL_STYLES, placeLabel } from '../lib/format';
import { describeWeatherCode, isNightTime } from '../lib/weather';
import { CityChips } from './CityChips';
import { Globe } from './Globe';
import { SearchBar } from './SearchBar';
import { WeatherIcon } from './WeatherIcon';
import { ActivityIcon, ArrowRightIcon, GlobeIcon, ShieldIcon, SparklesIcon } from './Icons';

interface HeroProps {
  location: LocationInfo;
  onSelectLocation: (location: LocationInfo) => void;
  onOpenDashboard: () => void;
  onOpenAssistant: () => void;
  locating: boolean;
  onLocatingChange: (locating: boolean) => void;
  weather: WeatherState;
  risk: RiskState;
  units: UnitSystem;
}

function ZapIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M13 2.5 5 13.5h6l-1 8 8-11h-6l1-8Z" />
    </svg>
  );
}

export function Hero({
  location,
  onSelectLocation,
  onOpenDashboard,
  onOpenAssistant,
  locating,
  onLocatingChange,
  weather,
  risk,
  units,
}: HeroProps) {
  const forecast = weather.forecast;
  const current = forecast?.current;
  const condition = forecast ? describeWeatherCode(current?.weather_code) : null;
  const assessment = risk.assessment;
  const level = assessment?.overall.level;
  const style = level ? LEVEL_STYLES[level] : null;

  return (
    <section className="relative overflow-hidden pb-8 pt-6 sm:pb-12 sm:pt-10" aria-labelledby="hero-title">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12 lg:px-8">
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-sky-300">
              <SparklesIcon size={13} />
              AWS Winter Hacks 2026
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-3 py-1 text-[11px] font-semibold text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Runs locally on AWS SAM · ₹0 budget
            </span>
          </div>

          <h1 id="hero-title" className="mt-4 font-display text-[2.55rem] font-semibold leading-[1.04] tracking-tight text-[color:var(--text)] sm:text-6xl">
            Winter weather risk,{' '}
            <span className="text-gradient">explained</span> — not guessed.
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
            WinterSafe AI pairs a live Open-Meteo forecast with a transparent rule-based risk engine running on AWS SAM local, then lets{' '}
            <strong className="font-semibold text-[color:var(--text)]">Nivara</strong> — your multilingual voice companion — answer real weather and safety questions out loud.
          </p>

          <div className="mt-6 max-w-xl">
            <SearchBar
              onSelect={onSelectLocation}
              onLocatingChange={onLocatingChange}
              currentLocation={location}
              autoFocus={false}
            />
            <div className="mt-3.5">
              <CityChips current={location} onSelect={onSelectLocation} />
            </div>
          </div>

          <div className="mt-6 grid max-w-xl gap-2.5 sm:grid-cols-3">
            <div className="surface-soft rounded-2xl p-3.5">
              <ActivityIcon size={18} className="text-sky-300" />
              <p className="mt-2 text-sm font-semibold text-[color:var(--text)]">Live Open-Meteo data</p>
              <p className="mt-0.5 text-xs leading-snug text-soft">Forecast, air quality &amp; geocoding — keyless, fetched in your browser.</p>
            </div>
            <div className="surface-soft rounded-2xl p-3.5">
              <ShieldIcon size={18} className="text-sky-300" />
              <p className="mt-2 text-sm font-semibold text-[color:var(--text)]">8-hazard rule engine</p>
              <p className="mt-0.5 text-xs leading-snug text-soft">Deterministic thresholds, published scores, zero AI guesswork.</p>
            </div>
            <div className="surface-soft rounded-2xl p-3.5">
              <ZapIcon size={18} className="text-sky-300" />
              <p className="mt-2 text-sm font-semibold text-[color:var(--text)]">Meet Nivara</p>
              <p className="mt-0.5 text-xs leading-snug text-soft">13 authored languages, browser voice, text always available.</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" onClick={onOpenAssistant} className="btn btn-primary !px-5 !py-3" data-testid="hero-ask-nivara">
              <SparklesIcon size={17} />
              Talk to Nivara
            </button>
            <button type="button" onClick={onOpenDashboard} className="btn btn-ghost !px-5 !py-3">
              Explore the risk dashboard
              <ArrowRightIcon size={16} />
            </button>
          </div>
        </div>

        <div className="relative">
          <div className="glass relative aspect-square overflow-hidden rounded-[2rem] sm:aspect-[1.08/1]">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(56,189,248,0.16),transparent_62%)]" />
            <Globe location={location} className="absolute inset-0" />

            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--bg)]/55 px-3 py-1.5 text-[11px] font-semibold text-muted backdrop-blur-md">
              <GlobeIcon size={13} className="text-sky-300" />
              3D globe · drag to spin
            </div>

            <div className="pointer-events-none absolute right-4 top-4 hidden items-center gap-1.5 rounded-full border border-[color:var(--border)] bg-[color:var(--bg)]/55 px-3 py-1.5 text-[11px] font-semibold text-muted backdrop-blur-md sm:flex">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-sky-400" />
              </span>
              {formatTemp(current?.temperature_2m, units)} in {location.name}
            </div>

            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-2.5">
              <div className="glass-strong max-w-[270px] rounded-2xl px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-300">Now in {location.name}</p>
                {weather.status === 'ready' && current && condition ? (
                  <div className="mt-1.5 flex items-center gap-3">
                    <WeatherIcon code={current.weather_code} isNight={isNightTime(forecast!)} size={44} />
                    <div>
                      <p className="font-display text-2xl font-semibold leading-none text-[color:var(--text)]">{formatTemp(current.temperature_2m, units)}</p>
                      <p className="mt-1 text-xs text-muted">{condition.short} · feels {formatTemp(current.apparent_temperature ?? current.temperature_2m, units)}</p>
                    </div>
                  </div>
                ) : weather.status === 'error' ? (
                  <p className="mt-1.5 text-xs text-muted">Live weather unavailable — see the panel below.</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    <div className="skeleton h-8 w-28" />
                    <div className="skeleton h-3 w-36" />
                  </div>
                )}
              </div>

              <div className="flex flex-col items-end gap-2">
                {assessment && level && style ? (
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className={`pointer-events-auto inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold uppercase tracking-wider backdrop-blur-md transition hover:brightness-110 ${style.bg} ${style.text} ${style.border}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                    Risk: {level} · {Math.round(assessment.overall.score)}/100
                  </button>
                ) : risk.status === 'loading' || risk.status === 'idle' ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3.5 py-2 text-xs font-semibold text-muted backdrop-blur-md">
                    <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Assessing risk…
                  </span>
                ) : risk.status === 'error' ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-2 text-xs font-semibold text-amber-300 backdrop-blur-md">
                    Risk engine offline
                  </span>
                ) : null}
                <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--bg)]/55 px-3 py-1 text-[10px] font-medium text-soft backdrop-blur-md">
                  {placeLabel(location)}
                </span>
              </div>
            </div>
          </div>

          {locating && (
            <div className="glass-strong absolute inset-0 z-20 grid place-items-center rounded-[2rem]" role="status">
              <div className="text-center">
                <span className="mx-auto inline-block h-8 w-8 animate-spin rounded-full border-2 border-sky-300 border-t-transparent" />
                <p className="mt-3 text-sm font-semibold text-[color:var(--text)]">Finding your location…</p>
                <p className="mt-1 text-xs text-soft">Uses your browser&apos;s location permission, then reverse-geocodes the city name.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
