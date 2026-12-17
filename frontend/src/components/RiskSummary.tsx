import type { RiskState } from '../hooks/useWeatherData';
import type { RiskLevel } from '../types';
import { LEVEL_LABELS, LEVEL_ORDER, LEVEL_STYLES } from '../lib/format';
import { AlertIcon, ArrowRightIcon, CheckIcon, RefreshIcon, ShieldIcon, SparklesIcon } from './Icons';

interface RiskSummaryProps {
  risk: RiskState;
  locationName: string;
  onRetry: () => void;
  onOpenDashboard?: () => void;
  compact?: boolean;
}

function ScoreRing({ score, level, size = 132 }: { score: number; level: RiskLevel; size?: number }) {
  const style = LEVEL_STYLES[level];
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const dash = (clamped / 100) * circumference;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 132 132" width={size} height={size} aria-hidden="true" className="-rotate-90">
        <circle cx="66" cy="66" r={radius} fill="none" stroke="var(--border)" strokeWidth="9" />
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke={style.hex}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          className="risk-ring-progress transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-display text-3xl font-semibold leading-none text-[color:var(--text)]">{Math.round(score)}</div>
          <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-soft">/ 100</div>
        </div>
      </div>
    </div>
  );
}

export function RiskSummary({ risk, locationName, onRetry, onOpenDashboard, compact = false }: RiskSummaryProps) {
  if (risk.status === 'loading' || risk.status === 'idle') {
    return (
      <section className="card-pad" aria-busy="true" aria-label="Running the rule engine" data-testid="risk-loading">
        <div className="flex items-center gap-3">
          <span className="relative grid h-11 w-11 place-items-center rounded-2xl bg-sky-400/12 text-sky-300">
            <ShieldIcon size={22} />
            <span className="absolute inset-0 animate-ping rounded-2xl border border-sky-400/40" />
          </span>
          <div>
            <h3 className="font-display text-lg font-semibold text-[color:var(--text)]">Running the rule engine…</h3>
            <p className="text-xs text-muted">Checking 8 winter hazards against transparent thresholds for {locationName}.</p>
          </div>
        </div>
        <div className="mt-6 flex flex-col items-center gap-5 sm:flex-row sm:items-start">
          <div className="skeleton h-[132px] w-[132px] !rounded-full" />
          <div className="w-full flex-1 space-y-3">
            <div className="skeleton h-5 w-32" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-11/12" />
            <div className="skeleton h-4 w-8/12" />
            <div className="flex gap-2 pt-2">
              <div className="skeleton h-7 w-24 !rounded-full" />
              <div className="skeleton h-7 w-24 !rounded-full" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (risk.status === 'error' || !risk.assessment) {
    return (
      <section className="card-pad" role="alert" data-testid="risk-error">
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-amber-300">
            <AlertIcon size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-semibold text-[color:var(--text)]">Risk engine unavailable</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{risk.error ?? 'The local WinterSafe API did not respond.'}</p>
            <p className="mt-2 text-xs leading-relaxed text-soft">
              The live weather above still comes straight from Open-Meteo. Risk analysis runs on the local AWS SAM API (<code className="font-mono">sam local start-api</code> on port 3000). Nivara will tell you when risk data is missing instead of guessing.
            </p>
            <button type="button" onClick={onRetry} className="btn btn-primary mt-4">
              <RefreshIcon size={16} />
              Retry risk analysis
            </button>
          </div>
        </div>
      </section>
    );
  }

  const { assessment } = risk;
  const { overall } = assessment;
  const level = overall.level;
  const style = LEVEL_STYLES[level];
  const counts = LEVEL_ORDER.map((key) => ({ key, count: overall.hazard_counts?.[key] ?? 0 }));
  const priority = assessment.priority_actions.slice(0, compact ? 2 : 3);
  const triggeredAssessed = assessment.hazards.filter((h) => h.assessed && h.triggered).length;

  return (
    <section className="card-pad relative overflow-hidden" aria-label="Overall winter risk" data-testid="risk-summary">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full blur-3xl"
        style={{ backgroundColor: style.softHex }}
        aria-hidden="true"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="eyebrow">
          <ShieldIcon size={15} />
          WinterSafe risk assessment
        </div>
        <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-2.5 py-1 font-mono text-[10px] text-soft">
          rule engine v{assessment.engine.version} · uses_ai_model: {String(assessment.engine.uses_ai_model)}
        </span>
      </div>

      <div className="relative mt-5 flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="flex items-center gap-4">
          <ScoreRing score={overall.score} level={level} />
          <div className="sm:hidden">
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${style.bg} ${style.text} ${style.border} border`}>
              <span className={`h-2 w-2 rounded-full ${style.dot}`} />
              {LEVEL_LABELS[level]}
            </span>
            <p className="mt-2 font-display text-xl font-semibold text-[color:var(--text)]">{overall.label}</p>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="hidden items-center gap-3 sm:flex">
            <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${style.bg} ${style.text} ${style.border}`}>
              <span className={`h-2 w-2 rounded-full ${style.dot}`} />
              {overall.label || LEVEL_LABELS[level]}
            </span>
            <span className="text-sm text-muted">
              Primary hazard: <strong className="font-semibold text-[color:var(--text)]">{overall.primary_hazard_title || 'None elevated'}</strong>
            </span>
          </div>
          {overall.primary_hazard_title && (
            <p className="mt-2 text-sm text-muted sm:hidden">
              Primary hazard: <strong className="font-semibold text-[color:var(--text)]">{overall.primary_hazard_title}</strong>
            </p>
          )}
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{assessment.summary}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {counts.map(({ key, count }) => {
              const s = LEVEL_STYLES[key];
              return (
                <span
                  key={key}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    count > 0 ? `${s.bg} ${s.text} ${s.border}` : 'border-[color:var(--border)] text-soft'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${count > 0 ? s.dot : 'bg-slate-500/50'}`} />
                  {count} {LEVEL_LABELS[key].toLowerCase()}
                </span>
              );
            })}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--border)] px-2.5 py-1 text-[11px] font-semibold text-soft">
              {triggeredAssessed} of {overall.assessed_hazards} assessed hazards flagged
            </span>
          </div>
        </div>
      </div>

      {priority.length > 0 && (
        <div className="relative mt-5 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] p-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-sky-300">
            <SparklesIcon size={14} />
            Do this first
          </p>
          <ul className="mt-2.5 space-y-2">
            {priority.map((action, index) => (
              <li key={action} className="flex items-start gap-2.5 text-sm leading-snug text-muted">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-400/15 font-mono text-[10px] font-bold text-sky-300">
                  {index + 1}
                </span>
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-xs text-soft">
          <CheckIcon size={14} className="text-emerald-400" />
          Deterministic thresholds, no AI model, no black box.
        </p>
        {onOpenDashboard && (
          <button type="button" onClick={onOpenDashboard} className="btn btn-ghost">
            Open risk dashboard
            <ArrowRightIcon size={15} />
          </button>
        )}
      </div>
    </section>
  );
}
