import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import type { LocationInfo, ThemeName, UnitSystem, ViewName } from './types';
import { DEFAULT_LOCATION } from './lib/samples';
import {
  STORAGE_KEYS,
  loadSavedLocation,
  loadThemePreference,
  loadUnitPreference,
  saveLocation,
  writeString,
} from './lib/storage';
import { useWeatherData } from './hooks/useWeatherData';
import { useVoiceAssistant } from './assistant/useVoiceAssistant';
import { NivaraDock } from './assistant/NivaraDock';
import { NivaraOverlay } from './assistant/NivaraOverlay';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CurrentWeather } from './components/CurrentWeather';
import { RiskSummary } from './components/RiskSummary';
import { Dashboard } from './components/Dashboard';
import { DocsModal } from './components/DocsModal';
import { Footer } from './components/Footer';
import { AlertIcon, ArrowRightIcon, BookOpenIcon, LayersIcon, ShieldIcon, SparklesIcon } from './components/Icons';

function readViewFromUrl(): ViewName {
  if (typeof window === 'undefined') return 'overview';
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  let query = '';
  try {
    query = (new URLSearchParams(window.location.search).get('view') ?? '').toLowerCase();
  } catch {
    query = '';
  }
  return hash === 'dashboard' || query === 'dashboard' ? 'dashboard' : 'overview';
}

/** Deterministic decorative snowfall (no randomness so SSR/tests stay stable). */
const SNOWFLAKES = [
  { left: 4, size: 4, duration: 19, delay: 2, drift: 28, opacity: 0.55 },
  { left: 11, size: 2.5, duration: 24, delay: 12, drift: -22, opacity: 0.4 },
  { left: 17, size: 3.5, duration: 21, delay: 6, drift: 36, opacity: 0.5 },
  { left: 24, size: 2, duration: 27, delay: 16, drift: -18, opacity: 0.42 },
  { left: 31, size: 5, duration: 23, delay: 9, drift: 24, opacity: 0.4 },
  { left: 38, size: 3, duration: 18, delay: 1, drift: -30, opacity: 0.55 },
  { left: 45, size: 2.5, duration: 26, delay: 14, drift: 20, opacity: 0.36 },
  { left: 52, size: 4, duration: 20, delay: 5, drift: -26, opacity: 0.46 },
  { left: 58, size: 2.5, duration: 28, delay: 19, drift: 32, opacity: 0.34 },
  { left: 64, size: 3.5, duration: 22, delay: 8, drift: -20, opacity: 0.5 },
  { left: 71, size: 2, duration: 25, delay: 3, drift: 26, opacity: 0.42 },
  { left: 77, size: 4.5, duration: 19, delay: 11, drift: -34, opacity: 0.38 },
  { left: 83, size: 3, duration: 27, delay: 17, drift: 18, opacity: 0.46 },
  { left: 89, size: 2.5, duration: 21, delay: 7, drift: -24, opacity: 0.44 },
  { left: 94, size: 4, duration: 24, delay: 13, drift: 30, opacity: 0.36 },
  { left: 98, size: 2.5, duration: 29, delay: 4, drift: -16, opacity: 0.4 },
];

function SnowLayer() {
  return (
    <div className="snow-layer" aria-hidden="true">
      {SNOWFLAKES.map((flake, index) => (
        <span
          key={index}
          className="snow-dot"
          style={
            {
              left: `${flake.left}%`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: `${flake.duration}s`,
              animationDelay: `-${flake.delay}s`,
              '--drift': `${flake.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export default function App() {
  const initialLocationRef = useRef<LocationInfo | null>(null);
  if (initialLocationRef.current === null) {
    initialLocationRef.current = loadSavedLocation() ?? DEFAULT_LOCATION;
  }

  const [theme, setTheme] = useState<ThemeName>(() => loadThemePreference());
  const [units, setUnits] = useState<UnitSystem>(() => loadUnitPreference());
  const [view, setView] = useState<ViewName>(() => readViewFromUrl());
  const [docsOpen, setDocsOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const {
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
  } = useWeatherData(initialLocationRef.current);

  // Apply theme to <html> and persist the preference.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#050b18' : '#eef5fc');
    writeString(STORAGE_KEYS.theme, theme);
  }, [theme]);

  // Persist temperature-unit preference.
  useEffect(() => {
    writeString(STORAGE_KEYS.unit, units);
  }, [units]);

  // Persist whichever location is active (including cities Nivara loads while answering).
  useEffect(() => {
    saveLocation(location);
  }, [location]);

  // Initial live data + local engine metadata (runs once, even under StrictMode).
  const bootedRef = useRef(false);
  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    void loadLocation(initialLocationRef.current ?? DEFAULT_LOCATION);
    void refreshHealth();
    void refreshThresholds();
  }, [loadLocation, refreshHealth, refreshThresholds]);

  // Keep view in sync with the URL hash / back-forward buttons.
  useEffect(() => {
    const sync = () => setView(readViewFromUrl());
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  const navigate = useCallback((next: ViewName) => {
    setView(next);
    const targetHash = next === 'dashboard' ? '#dashboard' : '#overview';
    if (window.location.hash !== targetHash) {
      try {
        window.history.pushState(null, '', targetHash);
      } catch {
        window.location.hash = targetHash;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  const handleSelectLocation = useCallback(
    (next: LocationInfo) => {
      void loadLocation(next);
      // loadLocation updates state, and the persistence effect above saves it.
    },
    [loadLocation],
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void refresh()
      .then((result) => {
        if (result.ok) void refreshHealth();
      })
      .finally(() => setRefreshing(false));
  }, [refresh, refreshHealth]);

  const handleRetryRisk = useCallback(() => {
    void retryRisk();
  }, [retryRisk]);

  const handleRefreshHealth = useCallback(() => {
    void refreshHealth();
  }, [refreshHealth]);

  const handleRefreshThresholds = useCallback(() => {
    void refreshThresholds();
  }, [refreshThresholds]);

  const toggleTheme = useCallback(() => setTheme((current) => (current === 'dark' ? 'light' : 'dark')), []);
  const toggleUnits = useCallback(() => setUnits((current) => (current === 'metric' ? 'imperial' : 'metric')), []);
  const openDocs = useCallback(() => setDocsOpen(true), []);
  const closeDocs = useCallback(() => setDocsOpen(false), []);

  const assistant = useVoiceAssistant({ units, ensureCurrent, loadLocation });
  const activeLang = assistant.activeLang;
  const dockUi = useMemo(() => assistant.ui, [assistant.ui]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen" data-view={view} data-theme={theme}>
        <div className="aurora" aria-hidden="true">
          <span className="aurora-blob aurora-blob-1" />
          <span className="aurora-blob aurora-blob-2" />
          <span className="aurora-blob aurora-blob-3" />
        </div>
        <SnowLayer />

        <a
          href="#main-content"
          className="sr-only z-50 rounded-xl bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to main content
        </a>

        <Header
          view={view}
          onNavigate={navigate}
          onOpenDocs={openDocs}
          onOpenAssistant={assistant.open}
          theme={theme}
          onToggleTheme={toggleTheme}
          units={units}
          onToggleUnits={toggleUnits}
          health={health}
          healthError={healthError}
        />

        <div id="main-content" tabIndex={-1} className="outline-none">
          {view === 'overview' ? (
            <>
              <Hero
                location={location}
                onSelectLocation={handleSelectLocation}
                onOpenDashboard={() => navigate('dashboard')}
                onOpenAssistant={assistant.open}
                locating={locating}
                onLocatingChange={setLocating}
                weather={weather}
                risk={risk}
                units={units}
              />

              <main className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
                <section
                  id="current-conditions"
                  aria-label="Current conditions and overall risk"
                  className="grid scroll-mt-24 gap-5 lg:grid-cols-[1.04fr_0.96fr] lg:items-start"
                >
                  <CurrentWeather
                    location={location}
                    weather={weather}
                    units={units}
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                  />
                  <div id="risk-overview" className="scroll-mt-28">
                    <RiskSummary
                      risk={risk}
                      locationName={location.name}
                      onRetry={handleRetryRisk}
                      onOpenDashboard={() => navigate('dashboard')}
                    />
                  </div>
                </section>

                <section aria-labelledby="inside-dashboard" className="mt-6 overflow-hidden rounded-[1.75rem]">
                  <div className="glass relative overflow-hidden rounded-[1.75rem] p-5 sm:p-7">
                    <div
                      className="pointer-events-none absolute inset-0"
                      aria-hidden="true"
                      style={{
                        background:
                          'radial-gradient(520px 260px at 92% 10%, rgba(56,189,248,0.18), transparent 62%), radial-gradient(420px 240px at 4% 100%, rgba(129,140,248,0.16), transparent 64%)',
                      }}
                    />
                    <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                      <div className="max-w-2xl">
                        <span className="eyebrow">
                          <LayersIcon size={14} />
                          Inside the dashboard
                        </span>
                        <h2 id="inside-dashboard" className="mt-2 font-display text-2xl font-semibold tracking-tight text-[color:var(--text)] sm:text-3xl">
                          Every hazard, every threshold, every action — in the open.
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-muted">
                          {risk.assessment
                            ? `The rule engine checked ${risk.assessment.overall.assessed_hazards} of ${risk.assessment.hazards.length} hazards for ${location.name} with zero AI black boxes.`
                            : 'The rule engine scores eight winter hazards using published thresholds. Live weather comes from Open-Meteo; scoring runs on the local AWS SAM API.'}{' '}
                          Open the dashboard for hourly charts, the preparation checklist, emergency guidance and the exact threshold table.
                        </p>
                        <div className="mt-5 flex flex-wrap gap-2.5">
                          <button type="button" onClick={() => navigate('dashboard')} className="btn btn-primary" data-testid="overview-open-dashboard">
                            <ShieldIcon size={16} />
                            Open the risk dashboard
                            <ArrowRightIcon size={15} />
                          </button>
                          <button type="button" onClick={assistant.open} className="btn btn-ghost">
                            <SparklesIcon size={16} />
                            Ask Nivara
                          </button>
                          <button type="button" onClick={openDocs} className="btn btn-ghost">
                            <BookOpenIcon size={16} />
                            How it works
                          </button>
                        </div>
                      </div>

                      <dl className="grid w-full shrink-0 grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-[340px] lg:grid-cols-1">
                        {[
                          {
                            term: '1 · Forecast & charts',
                            desc: 'Current conditions, next 24 hours, 7-day outlook and interactive 48-hour charts.',
                            icon: <SparklesIcon size={15} />,
                          },
                          {
                            term: '2 · Hazards & actions',
                            desc: 'Expandable hazard cards with measured inputs, priority actions and a local checklist.',
                            icon: <ShieldIcon size={15} />,
                          },
                          {
                            term: '3 · Engine & thresholds',
                            desc: 'Live /api/health, the full published threshold guide and honest data-gap reporting.',
                            icon: <AlertIcon size={15} />,
                          },
                        ].map((item) => (
                          <div key={item.term} className="surface-soft flex items-start gap-3 rounded-2xl px-3.5 py-3">
                            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-sky-400/12 text-sky-300">{item.icon}</span>
                            <div className="min-w-0">
                              <dt className="text-sm font-semibold text-[color:var(--text)]">{item.term}</dt>
                              <dd className="mt-0.5 text-xs leading-relaxed text-soft">{item.desc}</dd>
                            </div>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </section>
              </main>
            </>
          ) : (
            <main>
              <Dashboard
                location={location}
                weather={weather}
                risk={risk}
                health={health}
                healthError={healthError}
                thresholds={thresholds}
                thresholdsError={thresholdsError}
                units={units}
                refreshing={refreshing}
                onRefresh={handleRefresh}
                onRetryRisk={handleRetryRisk}
                onRefreshHealth={handleRefreshHealth}
                onRefreshThresholds={handleRefreshThresholds}
                onSelectLocation={handleSelectLocation}
                onBackToOverview={() => navigate('overview')}
                onOpenDocs={openDocs}
              />
            </main>
          )}
        </div>

        <Footer onOpenDocs={openDocs} onOpenAssistant={assistant.open} />

        <AnimatePresence>
          {!assistant.isOpen && (
            <NivaraDock key="nivara-dock" onOpen={assistant.open} ui={dockUi} activeLang={activeLang} />
          )}
          {assistant.isOpen && <NivaraOverlay key="nivara-overlay" assistant={assistant} />}
        </AnimatePresence>

        <DocsModal open={docsOpen} onClose={closeDocs} />
      </div>
    </MotionConfig>
  );
}
