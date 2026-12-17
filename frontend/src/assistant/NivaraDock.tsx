import { motion, useReducedMotion } from 'motion/react';
import { Nivara } from './Nivara';
import { SparklesIcon } from '../components/Icons';
import type { UiStrings } from './ui';
import type { LangCode } from './languages';

interface NivaraDockProps {
  onOpen: () => void;
  ui: UiStrings;
  activeLang: LangCode;
}

/**
 * Small, always-available Nivara mascot docked at the bottom-left with a
 * greeting bubble. The mascot shares a `layoutId` with the expanded overlay
 * mascot, so opening Nivara smoothly glides and enlarges it into the center.
 */
export function NivaraDock({ onOpen, ui, activeLang }: NivaraDockProps) {
  const reducedMotion = useReducedMotion() ?? false;
  const layoutTransition = reducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 240, damping: 26, mass: 0.9 };

  return (
    <div className="fixed bottom-3 left-3 z-40 flex items-end gap-2 sm:bottom-5 sm:left-5 sm:gap-2.5" data-testid="nivara-dock">
      <motion.button
        type="button"
        layoutId="nivara-mascot"
        transition={layoutTransition}
        onClick={onOpen}
        aria-label={`${ui.title} — ${ui.subtitle}`}
        data-testid="nivara-dock-button"
        className="nivara-dock-mascot group relative grid h-[76px] w-[72px] place-items-center rounded-[1.6rem] outline-none transition-transform duration-200 hover:-translate-y-1 active:scale-95 focus-visible:ring-2 focus-visible:ring-sky-300 sm:h-[96px] sm:w-[92px]"
      >
        <span className="nivara-dock-halo" aria-hidden="true" />
        <Nivara state="idle" decorative className="h-[86px] w-[80px] sm:h-[108px] sm:w-[98px]" />
        <span className="absolute -right-0.5 top-1 grid h-5 w-5 place-items-center rounded-full border border-sky-200/60 bg-gradient-to-br from-sky-300 to-cyan-400 text-slate-950 shadow-[0_6px_18px_-4px_rgba(56,189,248,0.9)]" aria-hidden="true">
          <SparklesIcon size={11} strokeWidth={2.2} />
        </span>
      </motion.button>

      <motion.button
        type="button"
        onClick={onOpen}
        initial={reducedMotion ? false : { opacity: 0, y: 12, x: -8 }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        transition={{ delay: reducedMotion ? 0 : 0.45, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="glass-strong group mb-2 hidden max-w-[270px] rounded-2xl rounded-bl-md px-3.5 py-2.5 text-left transition hover:border-sky-300/40 min-[430px]:block"
        data-testid="nivara-dock-bubble"
        lang={activeLang}
      >
        <span className="flex items-center gap-2">
          <span className="font-display text-[13px] font-semibold leading-tight text-[color:var(--text)]">{ui.title}</span>
          <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </span>
        </span>
        <span className="mt-0.5 block text-[11px] leading-snug text-muted">{ui.subtitle}</span>
        <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-sky-300 transition group-hover:text-sky-200">
          <SparklesIcon size={10} />
          {ui.micStart}
        </span>
      </motion.button>
    </div>
  );
}
