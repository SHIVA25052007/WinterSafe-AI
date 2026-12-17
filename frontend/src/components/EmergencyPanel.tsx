import type { RiskAssessment } from '../types';
import { AlertIcon, CheckIcon, InfoIcon, ShieldIcon } from './Icons';

interface EmergencyPanelProps {
  assessment: RiskAssessment;
}

/** Emergency guidance, data gaps and disclaimer surfaced from the risk engine. */
export function EmergencyPanel({ assessment }: EmergencyPanelProps) {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-amber-400/25 bg-amber-400/8 p-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-amber-300">
            <AlertIcon size={20} />
          </span>
          <div>
            <h3 className="font-display text-base font-semibold text-[color:var(--text)]">In an emergency, contact local emergency services</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              WinterSafe AI is an informational tool and is not connected to emergency dispatch. In India call 112 (or 108 for an ambulance); elsewhere use your local emergency number. Follow official instructions first.
            </p>
          </div>
        </div>
      </div>

      {assessment.emergency_guidance.length > 0 && (
        <div>
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[color:var(--text)]">
            <ShieldIcon size={17} className="text-amber-300" />
            Emergency guidance from the rule engine
          </h3>
          <ul className="mt-3 space-y-2">
            {assessment.emergency_guidance.map((line) => (
              <li key={line} className="flex items-start gap-2.5 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-3.5 py-3 text-sm leading-relaxed text-muted">
                <AlertIcon size={15} className="mt-0.5 shrink-0 text-amber-300" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {assessment.priority_actions.length > 0 && (
        <div>
          <h3 className="font-display text-base font-semibold text-[color:var(--text)]">All priority actions</h3>
          <ul className="mt-3 space-y-2">
            {assessment.priority_actions.map((action, index) => (
              <li key={action} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-400/15 font-mono text-[10px] font-bold text-sky-300">{index + 1}</span>
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {assessment.data_gaps.length > 0 && (
        <div>
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[color:var(--text)]">
            <InfoIcon size={16} className="text-sky-300" />
            Data gaps ({assessment.data_gaps.length})
          </h3>
          <ul className="mt-2.5 space-y-2">
            {assessment.data_gaps.map((gap) => (
              <li key={gap.hazard} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-3.5 py-3 text-sm text-muted">
                <p className="font-semibold text-[color:var(--text)]">{gap.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-soft">{gap.reason}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-2xl border border-[color:var(--border)] px-3.5 py-3 text-xs leading-relaxed text-soft">
        <CheckIcon size={14} className="mt-0.5 shrink-0 text-sky-300" />
        <p>
          <strong className="font-semibold text-muted">Engine disclaimer:</strong> {assessment.disclaimer}
        </p>
      </div>
    </div>
  );
}
