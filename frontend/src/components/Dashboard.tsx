import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { EngineHealth, LocationInfo, RiskLevel, ThresholdsInfo, UnitSystem } from '../types';
import type { RiskState, WeatherState } from '../hooks/useWeatherData';
import { formatRelativeUpdated, placeLabel } from '../lib/format';
import { CityChips } from './CityChips';
import { CurrentWeather } from './CurrentWeather';
import { HourlyForecast } from './HourlyForecast';
import { DailyForecast } from './DailyForecast';
import { OutlookCharts } from './Charts';
import { RiskSummary } from './RiskSummary';
import { HazardCard } from './HazardCard';
import { Checklist } from './Checklist';
import { EmergencyPanel } from './EmergencyPanel';
import { EnginePanel } from './EnginePanel';
import { SearchBar } from './SearchBar';
import { AlertIcon, ArrowRightIcon, BookOpenIcon, CalendarIcon, CheckIcon, LayersIcon, ListIcon, RefreshIcon, ShieldIcon } from './Icons';

export type DashboardTab = 'risk' | 'forecast' | 'prepare' | 'engine';

const TABS: { id: DashboardTab; label: string; short: string }[] = [
  { id: 'risk', label: 'Risk & hazards', short: 'Risk' },
  { id: 'forecast', label: 'Forecast & charts', short: 'Forecast' },
  { id: 'prepare', label: 'Checklist & emergency', short: 'Prepare' },
  { id: 'engine', label: 'Engine & thresholds', short: 'Engine' },
];

function tabIcon(id: DashboardTab, size = 16) {
  if (id === 'risk') return <ShieldIcon size={size} />;
  if (id === 'forecast') return <CalendarIcon size={size} />;
  if (id === 'prepare') return <ListIcon size={size} />;
  return <LayersIcon size={size} />;
}

interface DashboardProps {
  location: LocationInfo;
  weather: WeatherState;
  risk: RiskState;
  health: EngineHealth | null;
  healthError: string | null;
  thresholds: ThresholdsInfo | null;
  thresholdsError: string | null;
  units: UnitSystem;
  refreshing: boolean;
  onRefresh: () => void;
  onRetryRisk: () => void;
  onRefreshHealth: () => void;
  onRefreshThresholds: () => void;
  onSelectLocation: (location: LocationInfo) => void;
  onBackToOverview: () => void;
  onOpenDocs: () => void;
}

const RANK: Record<RiskLevel, number> = { low: 0, moderate: 1, high: 2, severe: 3 };

function PanelCard({ title, subtitle, children, action }: { title: string; subtitle?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="card-pad">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-[color:var(--text)]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs leading-relaxed text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Dashboard({
  location,
  weather,
  risk,
  health,
  healthError,
  thresholds,
  thresholdsError,
  units,
  refreshing,
  onRefresh,
  onRetryRisk,
  onRefreshHealth,
  onRefreshThresholds,
  onSelectLocation,
  onBackToOverview,
  onOpenDocs,
}: DashboardProps) {
  const [tab, setTab] = useState<DashboardTab>('risk');
  const tabRefs = useRef<Record<DashboardTab, HTMLButtonElement | null>>({ risk: null, forecast: null, prepare: null, engine: null });

  const assessment = risk.assessment;
  const hazards = assessment?.hazards ?? [];
  const sortedHazards = useMemo(() => {
    return [...hazards].sort((a, b) => {
      if (a.assessed !== b.assessed) return a.assessed ? -1 : 1;
      if (a.triggered !== b.triggered) return a.triggered ? -1 : 1;
      const rankDiff = RANK[(b.level ?? 'low') as RiskLevel] - RANK[(a.level ?? 'low') as RiskLevel];
      if (rankDiff !== 0) return rankDiff;
      return (b.score ?? 0) - (a.score ?? 0);
    });
  }, [hazards]);

  const hazardTitles = useMemo(() => {
    const map: Record<string, string> = {};
    for (const hazard of hazards) map[hazard.id] = hazard.title;
    return map;
  }, [hazards]);

  const primaryHazardId = assessment?.overall.primary_hazard ?? null;
  const firstFlaggedId = sortedHazards.find((h) => h.assessed && h.triggered && h.level !== 'low')?.id ?? null;

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TABS.length - 1;
    const next = TABS[nextIndex];
    setTab(next.id);
    tabRefs.current[next.id]?.focus();
  };

  const forecast = weather.forecast;

  const weatherStateNotice = (message: string) => (
    <section className="card-pad" role="alert">
      <div className="flex items-start gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-500/15 text-rose-300">
          <AlertIcon size={22} />
        </span>
        <div className="flex-1">
          <h3 className="font-display text-lg font-semibold text-[color:var(--text)]">Live forecast unavailable</h3>
          <p className="mt-1 text-sm text-muted">{message}</p>
          <button type="button" onClick={onRefresh} disabled={refreshing} className="btn btn-primary mt-4">
            <RefreshIcon size={15} className={refreshing ? 'animate-spin' : ''} />
            Retry forecast
          </button>
        </div>
      </div>
    </section>
  );

  const loadingCard = (label: string) => (
    <section className="card-pad" aria-busy="true">
      <div className="flex items-center gap-3">
        <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-sky-300 border-t-transparent" />
        <p className="text-sm font-medium text-muted">{label}</p>
      </div>
      <div className="mt-5 space-y-3">
        <div className="skeleton h-5 w-1/3" />
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-10/12" />
        <div className="skeleton h-36 w-full !rounded-2xl" />
      </div>
    </section>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 lg:px-8" data-testid="dashboard">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <button type="button" onClick={onBackToOverview} className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 transition hover:text-sky-200">
            <ArrowRightIcon size={13} className="rotate-180" />
            Back to overview
          </button>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[color:var(--text)] sm:text-4xl">Risk dashboard</h1>
          <p className="mt-1.5 text-sm text-muted">
            {placeLabel(location)}
            {weather.fetchedAt ? ` · updated ${formatRelativeUpdated(weather.fetchedAt)}` : ''}
            {assessment ? ` · rule engine v${assessment.engine.version}` : ''}
          </p>
        </div>
        <div className="w-full max-w-xl">
          <SearchBar onSelect={onSelectLocation} compact currentLocation={location} />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <CityChips current={location} onSelect={onSelectLocation} />
        <div className="flex items-center gap-2">
          <button type="button" onClick={onOpenDocs} className="btn btn-ghost !px-3 !py-1.5 !text-xs">
            <BookOpenIcon size={14} />
            How it works
          </button>
          <button type="button" onClick={onRefresh} disabled={refreshing} className="btn btn-ghost !px-3 !py-1.5 !text-xs">
            <RefreshIcon size={14} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing…' : 'Refresh all'}
          </button>
        </div>
      </div>

      <div className="no-scrollbar mt-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] p-1.5" role="tablist" aria-label="Risk dashboard sections">
        {TABS.map((item, index) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[item.id] = node;
              }}
              id={`dash-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`dash-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(item.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                selected
                  ? 'bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 shadow-[0_10px_24px_-12px_rgba(56,189,248,0.8)]'
                  : 'text-muted hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--text)]'
              }`}
            >
              {tabIcon(item.id)}
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden">{item.short}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        {tab === 'risk' && (
          <div id="dash-panel-risk" role="tabpanel" aria-labelledby="dash-tab-risk" className="space-y-5">
            <RiskSummary risk={risk} locationName={location.name} onRetry={onRetryRisk} onOpenDashboard={undefined} />
            {assessment ? (
              <PanelCard
                title="Hazard-by-hazard breakdown"
                subtitle={`${hazards.length} hazards checked against transparent thresholds. Expand any card to see measured inputs, actions and emergency guidance.`}
                action={
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--border)] px-2.5 py-1 text-[11px] font-semibold text-soft">
                    <CheckIcon size={12} className="text-emerald-400" />
                    Deterministic
                  </span>
                }
              >
                <div className="space-y-2.5">
                  {sortedHazards.map((hazard) => (
                    <HazardCard
                      key={hazard.id}
                      hazard={hazard}
                      units={units}
                      defaultOpen={hazard.id === (firstFlaggedId ?? primaryHazardId)}
                    />
                  ))}
                </div>
              </PanelCard>
            ) : risk.status === 'error' ? null : (
              <div className="skeleton h-24 w-full !rounded-3xl" />
            )}
          </div>
        )}

        {tab === 'forecast' && (
          <div id="dash-panel-forecast" role="tabpanel" aria-labelledby="dash-tab-forecast" className="space-y-5">
            {weather.status === 'loading' || !forecast ? (
              weather.status === 'error' ? (
                weatherStateNotice(weather.error ?? 'Open-Meteo did not respond.')
              ) : (
                loadingCard('Loading the live forecast from Open-Meteo…')
              )
            ) : (
              <>
                <CurrentWeather location={location} weather={weather} units={units} refreshing={refreshing} onRefresh={onRefresh} />
                <PanelCard title="Next 24 hours" subtitle="Scroll sideways to see temperature, precipitation chance, wind and snow hour by hour.">
                  <HourlyForecast forecast={forecast} units={units} />
                </PanelCard>
                <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
                  <PanelCard title="48-hour outlook charts" subtitle="Interactive charts rendered with Recharts from live Open-Meteo hourly data.">
                    <OutlookCharts forecast={forecast} units={units} />
                  </PanelCard>
                  <PanelCard title="7-day forecast" subtitle="Daily highs, lows, precipitation and snow totals.">
                    <DailyForecast forecast={forecast} units={units} />
                  </PanelCard>
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'prepare' && (
          <div id="dash-panel-prepare" role="tabpanel" aria-labelledby="dash-tab-prepare" className="space-y-5">
            {assessment ? (
              <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
                <PanelCard title="Preparation checklist" subtitle="Tick items off as you get ready. Progress is stored locally in your browser, per location.">
                  <Checklist items={assessment.checklist} location={location} hazardTitles={hazardTitles} />
                </PanelCard>
                <PanelCard title="Emergency guidance & data gaps" subtitle="What to do if conditions worsen, what the engine could not assess, and the engine disclaimer.">
                  <EmergencyPanel assessment={assessment} />
                </PanelCard>
              </div>
            ) : risk.status === 'error' ? (
              <RiskSummary risk={risk} locationName={location.name} onRetry={onRetryRisk} onOpenDashboard={undefined} />
            ) : (
              loadingCard('Waiting for the risk engine to finish assessing hazards…')
            )}
          </div>
        )}

        {tab === 'engine' && (
          <div id="dash-panel-engine" role="tabpanel" aria-labelledby="dash-tab-engine" className="card-pad">
            <EnginePanel
              health={health}
              healthError={healthError}
              thresholds={thresholds}
              thresholdsError={thresholdsError}
              onRefreshHealth={onRefreshHealth}
              onRefreshThresholds={onRefreshThresholds}
            />
          </div>
        )}
      </div>
    </div>
  );
}
