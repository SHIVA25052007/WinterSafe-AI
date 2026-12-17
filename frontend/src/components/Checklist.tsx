import { useEffect, useMemo, useState } from 'react';
import type { ChecklistItem, LocationInfo } from '../types';
import { readJson, STORAGE_KEYS, writeJson } from '../lib/storage';
import { CheckIcon, RefreshIcon, ShieldIcon } from './Icons';

interface ChecklistProps {
  items: ChecklistItem[];
  location: LocationInfo;
  hazardTitles: Record<string, string>;
}

function makeStorageKey(location: LocationInfo): string {
  return `${location.name.trim().toLowerCase()}|${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;
}

function loadChecked(key: string): string[] {
  const all = readJson<Record<string, unknown>>(STORAGE_KEYS.checklist, {});
  const entry = all && typeof all === 'object' ? all[key] : null;
  return Array.isArray(entry) ? entry.filter((item): item is string => typeof item === 'string') : [];
}

/** Interactive preparation checklist persisted per location in localStorage. */
export function Checklist({ items, location, hazardTitles }: ChecklistProps) {
  const storageKey = useMemo(() => makeStorageKey(location), [location]);
  const [checked, setChecked] = useState<Set<string>>(() => new Set(loadChecked(storageKey)));

  useEffect(() => {
    setChecked(new Set(loadChecked(storageKey)));
  }, [storageKey]);

  const persist = (next: Set<string>) => {
    const all = readJson<Record<string, unknown>>(STORAGE_KEYS.checklist, {});
    const map = all && typeof all === 'object' && !Array.isArray(all) ? { ...(all as Record<string, unknown>) } : {};
    map[storageKey] = Array.from(next);
    writeJson(STORAGE_KEYS.checklist, map);
  };

  const toggle = (id: string) => {
    setChecked((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      persist(next);
      return next;
    });
  };

  const reset = () => {
    const next = new Set<string>();
    setChecked(next);
    persist(next);
  };

  const relevant = items.filter((item) => item.id && item.text);
  const doneCount = relevant.filter((item) => checked.has(item.id)).length;
  const pct = relevant.length > 0 ? Math.round((doneCount / relevant.length) * 100) : 0;

  if (relevant.length === 0) {
    return (
      <p className="text-sm leading-relaxed text-muted">
        The risk engine did not return checklist items for this forecast. That usually means no hazard needed specific preparation steps — keep a warm layer and rain protection handy and re-check before heading out.
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-400/12 text-emerald-300">
            <ShieldIcon size={18} />
          </span>
          <div>
            <p className="text-sm font-semibold text-[color:var(--text)]">
              {doneCount} of {relevant.length} ready
            </p>
            <p className="text-xs text-soft">Saved automatically in this browser for {location.name}.</p>
          </div>
        </div>
        <button type="button" onClick={reset} disabled={doneCount === 0} className="btn btn-ghost !px-3 !py-1.5 !text-xs">
          <RefreshIcon size={13} />
          Reset list
        </button>
      </div>

      <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[color:var(--surface-hover)]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Checklist progress">
        <div className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-400 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>

      <ul className="mt-4 space-y-2">
        {relevant.map((item) => {
          const isChecked = checked.has(item.id);
          const hazardLabel = hazardTitles[item.hazard];
          return (
            <li key={item.id}>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-3.5 py-3 transition ${
                  isChecked
                    ? 'border-emerald-400/30 bg-emerald-400/8'
                    : 'border-[color:var(--border)] bg-[color:var(--surface-soft)] hover:border-[color:var(--border-strong)]'
                }`}
              >
                <input type="checkbox" checked={isChecked} onChange={() => toggle(item.id)} className="peer sr-only" />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400 ${
                    isChecked ? 'border-emerald-400 bg-emerald-400 text-slate-950' : 'border-[color:var(--border-strong)] bg-transparent text-transparent'
                  }`}
                >
                  <CheckIcon size={13} strokeWidth={2.6} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm leading-snug ${isChecked ? 'text-soft line-through' : 'text-[color:var(--text)]'}`}>{item.text}</span>
                  {hazardLabel && <span className="mt-1 inline-block rounded-full border border-[color:var(--border)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-soft">{hazardLabel}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
