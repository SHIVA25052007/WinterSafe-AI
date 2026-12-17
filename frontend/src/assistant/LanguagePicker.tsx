import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  LANGUAGES,
  getLanguage,
  isLangCode,
  type LangCode,
  type LanguageSetting,
} from './languages';
import { hasVoiceForLang } from './speech';
import { getUiStrings } from './ui';
import { CheckIcon, ChevronDownIcon, LanguageIcon, VolumeIcon } from '../components/Icons';

interface LanguagePickerProps {
  setting: LanguageSetting;
  activeLang: LangCode;
  voices: SpeechSynthesisVoice[];
  synthesisSupported: boolean;
  voicesLoaded: boolean;
  onChange: (next: LanguageSetting) => void;
  /** Optional className for positioning/layout tweaks. */
  className?: string;
}

interface PickerOption {
  value: LanguageSetting;
  nativeName: string;
  englishName: string;
  description?: string;
  short: string;
  voice: 'ready' | 'none' | 'unknown' | 'auto-ready' | 'auto-none' | 'auto-unknown';
}

type VoiceState = 'ready' | 'none' | 'unknown';

function voiceStateFor(code: LangCode, voices: SpeechSynthesisVoice[], synthesisSupported: boolean, voicesLoaded: boolean): VoiceState {
  if (!synthesisSupported) return 'none';
  if (voices.length > 0) return hasVoiceForLang(voices, code) ? 'ready' : 'none';
  if (voicesLoaded) return 'none';
  return 'unknown';
}

/**
 * Language menu for Nivara: Auto-detect plus 13 authored languages.
 * Every row shows native + English names and honest speech-voice availability
 * detected from the browser's real SpeechSynthesis voice list.
 */
export function LanguagePicker({ setting, activeLang, voices, synthesisSupported, voicesLoaded, onChange, className = '' }: LanguagePickerProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();
  const reducedMotion = useReducedMotion() ?? false;

  const ui = getUiStrings(activeLang);
  const currentLang = getLanguage(activeLang);
  const currentVoice = voiceStateFor(activeLang, voices, synthesisSupported, voicesLoaded);

  const options = useMemo<PickerOption[]>(() => {
    const autoVoice: PickerOption['voice'] =
      currentVoice === 'ready' ? 'auto-ready' : currentVoice === 'none' ? 'auto-none' : 'auto-unknown';
    return [
      {
        value: 'auto',
        nativeName: ui.languageAuto,
        englishName: 'Auto-detect',
        description: ui.languageAutoDesc,
        short: 'A',
        voice: autoVoice,
      },
      ...LANGUAGES.map((lang): PickerOption => {
        const state: VoiceState = voiceStateFor(lang.code, voices, synthesisSupported, voicesLoaded);
        return {
          value: lang.code,
          nativeName: lang.nativeName,
          englishName: lang.englishName,
          short: lang.short,
          voice: state,
        };
      }),
    ];
  }, [currentVoice, synthesisSupported, ui.languageAuto, ui.languageAutoDesc, voices, voicesLoaded]);

  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === setting));
  const optionId = (index: number) => `${listboxId}-opt-${index}`;

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = document.getElementById(optionId(activeIndex));
    node?.scrollIntoView?.({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex]);

  // If the available voice list changes while open (voices load asynchronously), keep the highlighted row valid.
  useEffect(() => {
    if (!open) setActiveIndex(selectedIndex);
  }, [open, selectedIndex]);

  const openMenu = (index = selectedIndex) => {
    setActiveIndex(index);
    setOpen(true);
  };

  const closeMenu = (refocus = false) => {
    setOpen(false);
    if (refocus) window.setTimeout(() => triggerRef.current?.focus(), 0);
  };

  const select = (value: LanguageSetting) => {
    onChange(value);
    closeMenu(true);
  };

  const move = (delta: 1 | -1) => {
    setActiveIndex((index) => (index + delta + options.length) % options.length);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) openMenu(Math.min(selectedIndex + 1, options.length - 1) || 0);
      else move(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) openMenu(selectedIndex);
      else move(-1);
    } else if (event.key === 'Home' && open) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End' && open) {
      event.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (open) {
        event.preventDefault();
        const option = options[activeIndex];
        if (option) select(option.value);
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
    } else if (event.key === 'Tab' && open) {
      closeMenu(false);
    }
  };

  const triggerLabel =
    setting === 'auto'
      ? `${ui.languageAuto} · ${currentLang.nativeName}`
      : currentLang.nativeName;

  const voiceBadge = (voice: PickerOption['voice']) => {
    const normalized = voice.startsWith('auto-') ? voice.slice(5) : voice;
    if (normalized === 'ready') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300" title={ui.speechReady}>
          <VolumeIcon size={11} />
          Voice
        </span>
      );
    }
    if (normalized === 'unknown') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[color:var(--border)] px-2 py-0.5 text-[10px] font-semibold text-soft" title={ui.languageSupportNote}>
          Checking…
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[color:var(--border)] px-2 py-0.5 text-[10px] font-semibold text-soft" title={ui.speechNoVoice}>
      Text only
      </span>
    );
  };

  return (
    <div ref={rootRef} className={`relative ${className}`} onKeyDown={handleKeyDown} data-testid="language-picker" data-lang={activeLang} lang={activeLang}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={open ? optionId(activeIndex) : undefined}
        aria-label={`${ui.languageListLabel}: ${triggerLabel}`}
        onClick={() => {
          if (open) closeMenu(false);
          else openMenu();
        }}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-2.5 text-xs font-semibold text-[color:var(--text)] transition hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-hover)]"
        data-testid="language-trigger"
      >
        <LanguageIcon size={15} className="text-sky-300" />
        <span className="hidden max-w-[124px] truncate sm:inline">{triggerLabel}</span>
        <span className="sm:hidden">{setting === 'auto' ? 'A' : currentLang.short}</span>
        <ChevronDownIcon size={14} className={`text-soft transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.16, ease: 'easeOut' }}
            className="glass-strong absolute end-0 top-[calc(100%+0.5rem)] z-50 w-[min(22rem,calc(100vw-2.25rem))] overflow-hidden rounded-2xl"
            data-testid="language-menu"
          >
            <div className="border-b border-[color:var(--border)] px-3.5 py-2.5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-sky-300">{ui.languageLabel}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-soft">13 authored languages · native names + voices detected from this browser</p>
            </div>
            <div
              role="listbox"
              id={listboxId}
              aria-label={ui.languageListLabel}
              className="max-h-[min(26rem,58dvh)] overflow-y-auto p-1.5"
            >
              {options.map((option, index) => {
                const active = index === activeIndex;
                const selected = option.value === setting;
                const isRtl = isLangCode(option.value) && getLanguage(option.value).dir === 'rtl';
                return (
                  <button
                    key={option.value}
                    id={optionId(index)}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    tabIndex={-1}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => select(option.value)}
                    data-testid={`language-option-${option.value}`}
                    data-has-voice={option.voice === 'ready' || option.voice === 'auto-ready'}
                    className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-start transition ${
                      active ? 'bg-[color:var(--surface-hover)]' : 'hover:bg-[color:var(--surface-soft)]'
                    }`}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-soft)] font-mono text-[11px] font-bold text-sky-300">
                      {option.short}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-[color:var(--text)]" dir={isRtl ? 'rtl' : 'ltr'} lang={option.value === 'auto' ? activeLang : option.value}>
                          {option.nativeName}
                        </span>
                        <span className="text-[11px] text-soft">{option.englishName}</span>
                      </span>
                      {option.description && <span className="mt-1 block text-[11px] leading-snug text-soft">{option.description}</span>}
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
                      {selected ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                          <CheckIcon size={12} strokeWidth={2.6} />
                          Active
                        </span>
                      ) : null}
                      {voiceBadge(option.voice)}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="border-t border-[color:var(--border)] bg-[color:var(--surface-soft)] px-3.5 py-2.5">
              <p className="text-[11px] leading-relaxed text-soft">{ui.languageSupportNote}</p>
              {currentVoice === 'none' && synthesisSupported && (
                <p className="mt-1.5 text-[11px] leading-relaxed text-amber-300/90">{ui.speechNoVoice}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
