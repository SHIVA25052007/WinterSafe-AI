import { useEffect, useState } from 'react';
import type { ThemeName, UnitSystem, ViewName } from '../types';
import type { EngineHealth } from '../types';
import { BrandMark, BookOpenIcon, MoonIcon, SparklesIcon, SunIcon } from './Icons';

interface HeaderProps {
  view: ViewName;
  onNavigate: (view: ViewName) => void;
  onOpenDocs: () => void;
  onOpenAssistant: () => void;
  theme: ThemeName;
  onToggleTheme: () => void;
  units: UnitSystem;
  onToggleUnits: () => void;
  health: EngineHealth | null;
  healthError: string | null;
}

function LayoutDashboardIcon({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="8" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="5" rx="1.8" />
      <rect x="13.5" y="11.5" width="7" height="9" rx="1.8" />
      <rect x="3.5" y="14.5" width="7" height="6" rx="1.8" />
    </svg>
  );
}

export function Header({
  view,
  onNavigate,
  onOpenDocs,
  onOpenAssistant,
  theme,
  onToggleTheme,
  units,
  onToggleUnits,
  health,
  healthError,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const engineOnline = Boolean(health && health.status === 'ok');
  const engineLabel = engineOnline ? 'Local SAM API online' : healthError ? 'Local API offline' : 'Checking local API…';

  return (
    <header
      className={`sticky top-0 z-30 transition-all duration-300 ${
        scrolled ? 'border-b border-[color:var(--border)] bg-[color:var(--bg)]/80 backdrop-blur-xl' : 'border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="flex shrink-0 items-center gap-2.5 rounded-xl text-left"
          aria-label="WinterSafe AI — go to overview"
        >
          <BrandMark size={34} />
          <span className="leading-tight">
            <span className="block font-display text-[17px] font-semibold tracking-tight text-[color:var(--text)]">
              WinterSafe <span className="text-gradient">AI</span>
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-soft sm:block">Winter risk, explained</span>
          </span>
        </button>

        <nav aria-label="Primary" className="ml-2 hidden items-center gap-1 md:flex">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            aria-current={view === 'overview' ? 'page' : undefined}
            className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
              view === 'overview' ? 'bg-[color:var(--surface-soft)] text-[color:var(--text)]' : 'text-muted hover:bg-[color:var(--surface-soft)] hover:text-[color:var(--text)]'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            aria-current={view === 'dashboard' ? 'page' : undefined}
            className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
              view === 'dashboard' ? 'bg-[color:var(--surface-soft)] text-[color:var(--text)]' : 'text-muted hover:bg-[color:var(--surface-soft)] hover:text-[color:var(--text)]'
            }`}
          >
            Risk dashboard
          </button>
          <button
            type="button"
            onClick={onOpenDocs}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-muted transition hover:bg-[color:var(--surface-soft)] hover:text-[color:var(--text)]"
          >
            <BookOpenIcon size={15} />
            How it works
          </button>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <span
            className="hidden items-center gap-1.5 rounded-full border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-muted lg:inline-flex"
            title={engineOnline ? `Risk engine ${health?.version} on ${health?.runtime}` : healthError ?? 'Contacting the local API'}
          >
            <span className={`relative flex h-1.5 w-1.5 ${engineOnline ? '' : 'opacity-80'}`}>
              {engineOnline && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
              <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${engineOnline ? 'bg-emerald-400' : healthError ? 'bg-rose-400' : 'bg-amber-400'}`} />
            </span>
            {engineLabel}
          </span>

          <button
            type="button"
            onClick={onToggleUnits}
            className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-2.5 py-1.5 font-mono text-xs font-semibold text-muted transition hover:border-[color:var(--border-strong)] hover:text-[color:var(--text)]"
            aria-label={`Switch temperature units (currently ${units === 'metric' ? 'Celsius' : 'Fahrenheit'})`}
            title="Switch units"
          >
            {units === 'metric' ? '°C' : '°F'}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="grid h-8 w-8 place-items-center rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] text-muted transition hover:border-[color:var(--border-strong)] hover:text-[color:var(--text)]"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>

          <button type="button" onClick={onOpenAssistant} className="btn btn-primary !px-3 sm:!px-4" data-testid="header-ask-nivara">
            <SparklesIcon size={15} />
            <span className="hidden sm:inline">Ask Nivara</span>
            <span className="sm:hidden">Nivara</span>
          </button>
        </div>
      </div>

      <nav aria-label="Primary mobile" className="flex items-center gap-1 overflow-x-auto px-4 pb-2 md:hidden">
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          aria-current={view === 'overview' ? 'page' : undefined}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
            view === 'overview' ? 'bg-[color:var(--surface-soft)] text-[color:var(--text)]' : 'text-muted'
          }`}
        >
          <LayoutDashboardIcon size={14} />
          Overview
        </button>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          aria-current={view === 'dashboard' ? 'page' : undefined}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
            view === 'dashboard' ? 'bg-[color:var(--surface-soft)] text-[color:var(--text)]' : 'text-muted'
          }`}
        >
          <LayoutDashboardIcon size={14} />
          Risk dashboard
        </button>
        <button
          type="button"
          onClick={onOpenDocs}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-muted"
        >
          <BookOpenIcon size={14} />
          How it works
        </button>
      </nav>
    </header>
  );
}
