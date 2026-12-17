import type { EngineHealth, RiskLevel, ThresholdsInfo } from '../types';
import { LEVEL_LABELS, LEVEL_STYLES } from '../lib/format';
import { ActivityIcon, AlertIcon, BookOpenIcon, CheckIcon, InfoIcon, LayersIcon, RefreshIcon } from './Icons';

interface EnginePanelProps {
  health: EngineHealth | null;
  healthError: string | null;
  thresholds: ThresholdsInfo | null;
  thresholdsError: string | null;
  onRefreshHealth: () => void;
  onRefreshThresholds: () => void;
}

function Fact({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-3.5 py-3">
      <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-soft">{label}</dt>
      <dd className={`mt-1 break-words text-sm font-semibold text-[color:var(--text)] ${mono ? 'font-mono text-[13px]' : ''}`}>{value}</dd>
    </div>
  );
}

/** Live engine health + published threshold guide fetched from /api/health and /api/thresholds. */
export function EnginePanel({ health, healthError, thresholds, thresholdsError, onRefreshHealth, onRefreshThresholds }: EnginePanelProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-sky-400/25 bg-sky-400/8 p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-400/15 text-sky-300">
            <BookOpenIcon size={20} />
          </span>
          <div>
            <h3 className="font-display text-base font-semibold text-[color:var(--text)]">Transparent by design: what is — and isn&apos;t — AI here</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              The risk assessment is a deterministic Python rule engine running on AWS Lambda (emulated locally with AWS SAM). Each hazard has published thresholds and tiers; every score can be traced to the measured inputs shown on each hazard card. No machine-learning model is called, and the API reports <code className="rounded bg-[color:var(--bg)]/50 px-1.5 py-0.5 font-mono text-xs text-sky-200">uses_ai_model: false</code>.
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Nivara&apos;s understanding is a deterministic, authored multilingual keyword + pattern matcher, and her voice uses your browser&apos;s built-in Web Speech API. The &ldquo;AI&rdquo; in WinterSafe AI is the product experience — not a hidden model.
            </p>
          </div>
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[color:var(--text)]">
            <ActivityIcon size={17} className="text-sky-300" />
            Live engine health <span className="font-mono text-xs font-normal text-soft">GET /api/health</span>
          </h3>
          <button type="button" onClick={onRefreshHealth} className="btn btn-ghost !px-3 !py-1.5 !text-xs">
            <RefreshIcon size={13} />
            Refresh
          </button>
        </div>

        {health ? (
          <>
            <dl className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <Fact label="Status" value={health.status === 'ok' ? 'OK — responding' : health.status} />
              <Fact label="Service" value={health.service} mono />
              <Fact label="Engine version" value={`${health.engine} v${health.version}`} />
              <Fact label="Method" value={health.method} />
              <Fact label="Uses AI model" value={String(health.uses_ai_model)} mono />
              <Fact label="Thresholds version" value={health.thresholds_version} mono />
              <Fact label="Environment" value={health.environment} mono />
              <Fact label="Runtime" value={health.runtime} mono />
              <Fact label="SAM local emulation" value={health.sam_local_emulation ? 'Yes — running locally' : 'No'} />
              <Fact label="Server time (UTC)" value={health.time_utc} mono />
            </dl>
            {health.routes.length > 0 && (
              <div className="mt-3 overflow-hidden rounded-2xl border border-[color:var(--border)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[color:var(--surface-soft)] text-soft">
                    <tr>
                      <th scope="col" className="px-3.5 py-2 font-semibold">Method</th>
                      <th scope="col" className="px-3.5 py-2 font-semibold">Route</th>
                      <th scope="col" className="hidden px-3.5 py-2 font-semibold sm:table-cell">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[color:var(--border)] text-muted">
                    {health.routes.map((route) => (
                      <tr key={`${route.method}-${route.path}`}>
                        <td className="px-3.5 py-2 font-mono text-[11px] font-semibold text-sky-300">{route.method}</td>
                        <td className="px-3.5 py-2 font-mono text-[11px] text-[color:var(--text)]">{route.path}</td>
                        <td className="hidden px-3.5 py-2 sm:table-cell">{route.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-2.5 text-[11px] leading-relaxed text-soft">{health.disclaimer}</p>
          </>
        ) : healthError ? (
          <div className="mt-3 rounded-2xl border border-amber-400/25 bg-amber-400/8 p-4" role="alert">
            <p className="flex items-center gap-2 text-sm font-semibold text-amber-200">
              <AlertIcon size={16} />
              Health endpoint unavailable
            </p>
            <p className="mt-1 text-sm text-muted">{healthError}</p>
            <p className="mt-1.5 text-xs text-soft">
              Start the local API from the project root with <code className="font-mono">sam local start-api --port 3000</code> (Docker required) and refresh.
            </p>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-2 text-sm text-muted" role="status">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Contacting the local risk API…
          </div>
        )}
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[color:var(--text)]">
            <LayersIcon size={17} className="text-sky-300" />
            Published threshold guide <span className="font-mono text-xs font-normal text-soft">GET /api/thresholds</span>
          </h3>
          <button type="button" onClick={onRefreshThresholds} className="btn btn-ghost !px-3 !py-1.5 !text-xs">
            <RefreshIcon size={13} />
            Refresh
          </button>
        </div>

        {thresholds ? (
          <div className="mt-3 space-y-4">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {thresholds.levels.map((level) => {
                const style = LEVEL_STYLES[level.id as RiskLevel] ?? LEVEL_STYLES.low;
                return (
                  <div key={level.id} className={`rounded-2xl border p-3.5 ${style.bg} ${style.border}`}>
                    <p className={`flex items-center gap-2 text-sm font-bold ${style.text}`}>
                      <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                      {level.label}
                      <span className="ml-auto font-mono text-[10px] font-medium opacity-70">rank {level.rank} · {level.color}</span>
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{level.description}</p>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              {thresholds.hazards.map((hazard) => (
                <details key={hazard.id} className="group rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] p-4 open:border-[color:var(--border-strong)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                    <span>
                      <span className="block font-display text-sm font-semibold text-[color:var(--text)]">{hazard.title}</span>
                      <span className="mt-0.5 block text-[11px] text-soft">Unit: {hazard.unit} · Window: {hazard.window}</span>
                    </span>
                    <span className="rounded-full border border-[color:var(--border)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-soft transition group-open:bg-sky-400/15 group-open:text-sky-200">
                      Tiers
                    </span>
                  </summary>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">{hazard.summary}</p>
                  <div className="mt-3 overflow-hidden rounded-xl border border-[color:var(--border)]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[color:var(--bg)]/40 text-soft">
                        <tr>
                          <th scope="col" className="w-24 px-3 py-2 font-semibold">Level</th>
                          <th scope="col" className="px-3 py-2 font-semibold">Rule</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[color:var(--border)] text-muted">
                        {hazard.tiers.map((tier) => {
                          const style = LEVEL_STYLES[tier.level] ?? LEVEL_STYLES.low;
                          return (
                            <tr key={`${hazard.id}-${tier.level}`}>
                              <td className="px-3 py-2 align-top">
                                <span className={`inline-flex items-center gap-1.5 font-semibold ${style.text}`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                                  {LEVEL_LABELS[tier.level as RiskLevel] ?? tier.level}
                                </span>
                              </td>
                              <td className="px-3 py-2 align-top leading-relaxed">{tier.rule}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {hazard.note && <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-relaxed text-soft"><InfoIcon size={13} className="mt-0.5 shrink-0" /> {hazard.note}</p>}
                </details>
              ))}
            </div>

            {thresholds.assumptions.length > 0 && (
              <div className="rounded-2xl border border-[color:var(--border)] p-4">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-soft">Assumptions &amp; scope</h4>
                <ul className="mt-2 space-y-1.5">
                  {thresholds.assumptions.map((assumption) => (
                    <li key={assumption} className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                      <CheckIcon size={13} className="mt-0.5 shrink-0 text-sky-300" />
                      <span>{assumption}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] leading-relaxed text-soft">{thresholds.disclaimer}</p>
              </div>
            )}
          </div>
        ) : thresholdsError ? (
          <div className="mt-3 rounded-2xl border border-amber-400/25 bg-amber-400/8 p-4" role="alert">
            <p className="flex items-center gap-2 text-sm font-semibold text-amber-200">
              <AlertIcon size={16} />
              Threshold guide unavailable
            </p>
            <p className="mt-1 text-sm text-muted">{thresholdsError}</p>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-2 text-sm text-muted" role="status">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Loading published thresholds…
          </div>
        )}
      </div>
    </div>
  );
}
