import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Nivara, type NivaraMood } from './Nivara';
import { LanguagePicker } from './LanguagePicker';
import type { VoiceAssistantApi } from './useVoiceAssistant';
import { getLanguage } from './languages';
import { getVoices } from './speech';
import { useModalBehavior } from '../hooks/useModalBehavior';
import {
  AlertIcon,
  BrandMark,
  HeartIcon,
  InfoIcon,
  MicIcon,
  MicOffIcon,
  SendIcon,
  ShieldIcon,
  SparklesIcon,
  StopIcon,
  TrashIcon,
  VolumeIcon,
  XIcon,
} from '../components/Icons';

interface NivaraOverlayProps {
  assistant: VoiceAssistantApi;
}

const STATE_UI_KEY = {
  idle: 'ready',
  listening: 'listening',
  thinking: 'thinking',
  speaking: 'speaking',
  happy: 'ready',
} as const;

function Waveform({ bars = 9, className = '' }: { bars?: number; className?: string }) {
  const heights = [10, 16, 24, 14, 28, 20, 12, 22, 15, 18, 11];
  return (
    <span className={`inline-flex h-8 items-center justify-center gap-[3px] ${className}`} aria-hidden="true">
      {Array.from({ length: bars }).map((_, index) => (
        <span
          key={index}
          className="nivara-wave-bar"
          style={{
            height: `${heights[index % heights.length]}px`,
            animationDelay: `${(index % 7) * 0.09}s`,
          }}
        />
      ))}
    </span>
  );
}

function CapabilityRow({ ok, neutral = false, icon, text }: { ok: boolean; neutral?: boolean; icon: ReactNode; text: string }) {
  const tone = neutral
    ? 'text-muted'
    : ok
      ? 'text-emerald-300'
      : 'text-amber-300';
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-3 py-2 text-start">
      <span className={`mt-0.5 shrink-0 ${tone}`}>{icon}</span>
      <span className="min-w-0 flex-1 text-[11px] leading-snug text-muted">{text}</span>
      {!neutral && (
        <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${ok ? 'bg-emerald-400' : 'bg-amber-400'}`} aria-hidden="true" />
      )}
    </div>
  );
}

function statusIcon(state: NivaraMood) {
  switch (state) {
    case 'listening':
      return <MicIcon size={14} />;
    case 'thinking':
      return <SparklesIcon size={14} className="animate-spin [animation-duration:2.8s]" />;
    case 'speaking':
      return <VolumeIcon size={14} />;
    case 'happy':
      return <HeartIcon size={14} />;
    default:
      return <SparklesIcon size={14} />;
  }
}

/**
 * Expanded Nivara voice-assistant dialog. It owns the conversation UI around
 * the `useVoiceAssistant` state machine: consent, visible transcripts, notices,
 * text fallback, quick suggestions, language selection (13 languages + auto)
 * and honest capability indicators for browser speech support.
 */
export function NivaraOverlay({ assistant }: NivaraOverlayProps) {
  const {
    minimize: onMinimize,
    endConversation: onEnd,
    messages,
    state,
    interimText,
    notice,
    clearNotice,
    showConsent,
    grantConsentAndStart,
    declineConsent,
    startVoice,
    cancelCurrent,
    submitText,
    langSetting,
    setLangSetting,
    activeLang,
    ui,
    recognitionSupported,
    synthesisSupported,
    voicesLoaded,
    langHasVoice,
  } = assistant;

  const reducedMotion = useReducedMotion() ?? false;
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const consentAllowRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState('');
  const [consentBusy, setConsentBusy] = useState(false);

  const language = getLanguage(activeLang);
  const statusLabel = ui[STATE_UI_KEY[state]];
  const voices = getVoices();
  const voicesVersion = `${voices.length}:${voicesLoaded ? 1 : 0}:${voices.map((voice) => voice.lang).join(',')}`;
  // Referencing voicesVersion keeps the picker's voice badges fresh after the async `voiceschanged` event.
  void voicesVersion;

  useModalBehavior({
    open: true,
    onClose: onMinimize,
    containerRef: dialogRef,
    initialFocusRef: inputRef,
    restoreFocus: false,
  });

  // Keep the latest message / live transcript in view.
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages, state, interimText, notice, showConsent]);

  // Move focus to the consent action when the consent panel appears.
  useEffect(() => {
    if (!showConsent) return undefined;
    const timer = window.setTimeout(() => consentAllowRef.current?.focus({ preventScroll: true }), 35);
    return () => window.clearTimeout(timer);
  }, [showConsent]);

  const focusInput = useCallback(() => {
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 0);
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    submitText(text);
    setDraft('');
    focusInput();
  };

  const handleDraftChange = (value: string) => {
    if (state === 'listening' && draft.length === 0 && value.length > 0) {
      // Typing switches to text input without submitting whatever the mic heard.
      assistant.pauseListening();
    }
    setDraft(value);
  };

  const handleSuggestion = (question: string) => {
    submitText(question);
    focusInput();
  };

  const handleAllow = async () => {
    if (consentBusy) return;
    setConsentBusy(true);
    try {
      await grantConsentAndStart();
    } finally {
      setConsentBusy(false);
    }
  };

  const handleTypeInstead = () => {
    declineConsent();
    focusInput();
  };

  const handleClose = () => {
    onMinimize();
  };

  const suggestions = useMemo(
    () => [ui.quickWeather, ui.quickRain, ui.quickTravel, ui.quickSafety],
    [ui.quickWeather, ui.quickRain, ui.quickTravel, ui.quickSafety],
  );

  const capabilityLine = !recognitionSupported
    ? ui.voiceUnsupported
    : !synthesisSupported
      ? ui.speechUnsupported
      : voicesLoaded && !langHasVoice
        ? ui.speechNoVoice
        : `${ui.voiceReady} · ${ui.speechReady}`;

  const speechCapabilityOk = synthesisSupported && (langHasVoice || !voicesLoaded);
  const speechCapabilityText = !synthesisSupported
    ? ui.speechUnsupported
    : voicesLoaded && !langHasVoice
      ? ui.speechNoVoice
      : ui.speechReady;

  const noticeText = notice ? ui[notice.code] : null;
  const statusTone =
    state === 'listening'
      ? 'border-cyan-300/45 bg-cyan-400/12 text-cyan-200'
      : state === 'thinking'
        ? 'border-indigo-300/40 bg-indigo-400/12 text-indigo-200'
        : state === 'speaking'
          ? 'border-sky-300/45 bg-sky-400/12 text-sky-200'
          : state === 'happy'
            ? 'border-emerald-300/40 bg-emerald-400/12 text-emerald-200'
            : 'border-[color:var(--border)] bg-[color:var(--surface-soft)] text-muted';

  const mascotTransition = reducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 210, damping: 25, mass: 0.9 };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.24, ease: 'easeOut' }}
      data-testid="nivara-overlay-root"
    >
      <div
        className="absolute inset-0 bg-[#020817]/72 backdrop-blur-md"
        onClick={handleClose}
        aria-hidden="true"
        data-testid="nivara-backdrop"
      />

      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="nivara-dialog-title"
        aria-describedby="nivara-dialog-subtitle"
        tabIndex={-1}
        dir={language.dir}
        lang={activeLang}
        data-testid="nivara-overlay"
        data-state={state}
        data-lang={activeLang}
        data-lang-setting={langSetting}
        initial={reducedMotion ? false : { opacity: 0, scale: 0.88, x: -72, y: 64 }}
        animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, x: -56, y: 56 }}
        transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 235, damping: 27, mass: 0.9 }}
        className="glass-strong relative flex h-[min(820px,94dvh)] w-full max-w-5xl flex-col overflow-hidden rounded-[1.75rem] shadow-[var(--shadow-pop)] outline-none sm:rounded-[2.1rem]"
      >
        {/* soft aurora wash inside the dialog */}
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(620px 360px at 8% 0%, rgba(56,189,248,0.16), transparent 64%), radial-gradient(520px 340px at 100% 8%, rgba(129,140,248,0.14), transparent 62%), radial-gradient(520px 320px at 50% 110%, rgba(34,211,238,0.1), transparent 64%)',
          }}
        />

        {/* Header */}
        <header className="relative z-30 flex shrink-0 items-center justify-between gap-2 border-b border-[color:var(--border)] px-3.5 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size={32} />
            <div className="min-w-0">
              <h2 id="nivara-dialog-title" className="truncate font-display text-[17px] font-semibold leading-tight text-[color:var(--text)]" data-testid="nivara-title">
                {ui.title}
              </h2>
              <p id="nivara-dialog-subtitle" className="hidden truncate text-[11px] text-soft sm:block">
                {ui.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <LanguagePicker
              setting={langSetting}
              activeLang={activeLang}
              voices={voices}
              synthesisSupported={synthesisSupported}
              voicesLoaded={voicesLoaded}
              onChange={setLangSetting}
            />
            <button
              type="button"
              onClick={onEnd}
              className="grid h-9 w-9 place-items-center rounded-xl border border-transparent text-soft transition hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-200"
              aria-label={ui.end}
              title={ui.end}
              data-testid="nivara-end"
            >
              <TrashIcon size={16} />
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="grid h-9 w-9 place-items-center rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] text-muted transition hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--text)]"
              aria-label={ui.close}
              title={ui.close}
              data-testid="nivara-minimize"
            >
              <XIcon size={16} />
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden lg:grid lg:grid-cols-[minmax(272px,0.82fr)_minmax(0,1.18fr)]">
          {/* Mascot + status column */}
          <aside className="relative flex shrink-0 flex-col items-center gap-2.5 border-b border-[color:var(--border)] px-4 pb-3 pt-3 text-center sm:gap-3 sm:pb-4 sm:pt-4 lg:gap-3.5 lg:overflow-y-auto lg:border-b-0 lg:border-e lg:px-6 lg:pb-6 lg:pt-7">
            <div className="relative grid place-items-center">
              {state === 'listening' && (
                <>
                  <span className="nivara-listening-ring" aria-hidden="true" />
                  <span className="nivara-listening-ring nivara-listening-ring-2" aria-hidden="true" />
                  <span className="nivara-listening-ring nivara-listening-ring-3" aria-hidden="true" />
                </>
              )}
              {state === 'speaking' && (
                <>
                  <span className="nivara-listening-ring !border-sky-400/45" aria-hidden="true" />
                  <span className="nivara-listening-ring nivara-listening-ring-2 !border-indigo-400/40" aria-hidden="true" />
                </>
              )}
              <span
                className="pointer-events-none absolute inset-x-[-12%] bottom-[-6%] top-[8%] rounded-full opacity-80 blur-2xl"
                aria-hidden="true"
                style={{
                  background:
                    state === 'listening'
                      ? 'radial-gradient(circle, rgba(34,211,238,0.34), transparent 66%)'
                      : state === 'speaking'
                        ? 'radial-gradient(circle, rgba(56,189,248,0.36), transparent 66%)'
                        : state === 'thinking'
                          ? 'radial-gradient(circle, rgba(129,140,248,0.3), transparent 66%)'
                          : 'radial-gradient(circle, rgba(56,189,248,0.24), transparent 66%)',
                }}
              />
              <motion.div
                layoutId="nivara-mascot"
                transition={mascotTransition}
                className="relative h-[124px] w-[116px] sm:h-[168px] sm:w-[156px] lg:h-[228px] lg:w-[212px]"
                data-testid="nivara-overlay-mascot"
              >
                <Nivara state={state} className="h-full w-full" ariaLabel={`${ui.title} — ${statusLabel}`} />
              </motion.div>
            </div>

            <div className="relative flex flex-col items-center gap-1.5">
              <div
                role="status"
                aria-live="polite"
                data-testid="nivara-status"
                data-state={state}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.1em] transition-colors ${statusTone}`}
              >
                {statusIcon(state)}
                <span>{statusLabel}</span>
              </div>
              {state === 'listening' && (
                <p className="text-xs font-medium text-cyan-200/90" data-testid="nivara-listening-hint">
                  {ui.listeningHint}
                </p>
              )}
              {state === 'thinking' && <p className="text-xs text-muted">{ui.thinkingBubble}</p>}
              {(state === 'listening' || state === 'speaking') && (
                <div className="mt-0.5 rounded-full border border-[color:var(--border)] bg-[color:var(--bg)]/30 px-3 py-1">
                  <Waveform bars={state === 'listening' ? 11 : 9} />
                </div>
              )}
            </div>

            <div className="mt-auto hidden w-full max-w-[270px] space-y-2 pt-1 lg:block">
              <CapabilityRow ok={recognitionSupported} icon={<MicIcon size={14} />} text={recognitionSupported ? ui.voiceReady : ui.voiceUnsupported} />
              <CapabilityRow
                ok={speechCapabilityOk}
                neutral={synthesisSupported && !voicesLoaded}
                icon={<VolumeIcon size={14} />}
                text={synthesisSupported && !voicesLoaded ? ui.languageSupportNote : speechCapabilityText}
              />
              <p className="px-1 text-start text-[10.5px] leading-relaxed text-soft">{ui.privacy}</p>
            </div>
          </aside>

          {/* Conversation column */}
          <section className="relative flex min-h-0 min-w-0 flex-1 flex-col" aria-label={ui.conversationLabel}>
            <div
              ref={scrollRef}
              role="log"
              aria-live="polite"
              aria-relevant="additions text"
              aria-label={ui.conversationLabel}
              className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-4 sm:px-5"
              data-testid="nivara-conversation"
            >
              {messages.map((message) => {
                const isUser = message.role === 'user';
                const messageLang = getLanguage(message.lang);
                return (
                  <div
                    key={message.id}
                    className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}
                    dir="ltr"
                    data-testid={isUser ? 'nivara-message-user' : 'nivara-message-assistant'}
                    data-via={message.via ?? undefined}
                    data-message-kind={message.kind ?? undefined}
                  >
                    <span
                      className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-xl border ${
                        isUser
                          ? 'border-sky-300/30 bg-sky-400/10 text-sky-300'
                          : 'border-sky-300/35 bg-gradient-to-br from-sky-400/25 to-indigo-400/20 text-sky-200'
                      }`}
                      aria-hidden="true"
                    >
                      {isUser ? <MicIcon size={13} /> : <SparklesIcon size={13} />}
                    </span>
                    <div className={`min-w-0 max-w-[86%] sm:max-w-[82%] ${isUser ? 'items-end text-end' : 'items-start text-start'} flex flex-col`}>
                      {isUser && (
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-soft">
                          {message.via === 'voice' ? ui.youSaid : ui.youTyped}
                        </p>
                      )}
                      <div
                        dir={messageLang.dir}
                        lang={message.lang}
                        className={`w-fit rounded-2xl px-3.5 py-2.5 text-start text-[13.5px] leading-relaxed [overflow-wrap:anywhere] ${
                          isUser
                            ? 'rounded-tr-md bg-gradient-to-br from-sky-400 to-cyan-300 font-semibold text-slate-950 shadow-[0_12px_26px_-16px_rgba(56,189,248,0.9)]'
                            : 'rounded-tl-md border border-[color:var(--border)] bg-[color:var(--surface-soft)] text-[color:var(--text)]'
                        }`}
                        data-testid={isUser ? 'nivara-transcript' : 'nivara-answer'}
                      >
                        {message.text}
                      </div>
                    </div>
                  </div>
                );
              })}

              {state === 'thinking' && (
                <div className="flex items-start gap-2.5" dir="ltr" data-testid="nivara-thinking">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-xl border border-sky-300/35 bg-gradient-to-br from-sky-400/25 to-indigo-400/20 text-sky-200" aria-hidden="true">
                    <SparklesIcon size={13} className="animate-spin [animation-duration:2.6s]" />
                  </span>
                  <div className="flex items-center gap-2.5 rounded-2xl rounded-tl-md border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-3.5 py-2.5 text-[13px] text-muted">
                    <span className="flex items-center gap-1 text-sky-300" aria-hidden="true">
                      <span className="nivara-typing-dot" />
                      <span className="nivara-typing-dot" />
                      <span className="nivara-typing-dot" />
                    </span>
                    <span>{ui.thinkingBubble}</span>
                  </div>
                </div>
              )}

              {state === 'listening' && (
                <div className="flex items-start gap-2.5" dir="ltr" data-testid="nivara-listening-live">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-xl border border-cyan-300/40 bg-cyan-400/15 text-cyan-200" aria-hidden="true">
                    <MicIcon size={13} />
                  </span>
                  {interimText ? (
                    <div
                      className="min-w-0 max-w-[88%] rounded-2xl rounded-tl-md border border-cyan-300/35 bg-cyan-400/10 px-3.5 py-3"
                      data-testid="nivara-interim"
                      lang={activeLang}
                    >
                      <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200">
                        <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-70" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
                        </span>
                        {ui.hearing}
                      </p>
                      <p className="mt-1.5 text-start text-[15px] font-semibold leading-relaxed text-[color:var(--text)]" dir={language.dir}>
                        “{interimText}”
                      </p>
                      <p className="mt-1.5 text-start text-[11px] text-soft">{ui.listeningHint}</p>
                    </div>
                  ) : (
                    <div className="rounded-2xl rounded-tl-md border border-dashed border-cyan-300/35 bg-cyan-400/6 px-3.5 py-3 text-[13px] text-muted">
                      <span className="flex items-center gap-2 font-semibold text-cyan-100">
                        <Waveform bars={6} className="!h-5" />
                        {ui.listening}
                      </span>
                      <span className="mt-1 block text-[11px] text-soft">{ui.listeningHint}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Composer / notices / consent */}
            <div className="shrink-0 border-t border-[color:var(--border)] bg-[color:var(--bg)]/28 px-3.5 pb-3.5 pt-3 sm:px-5 sm:pb-4">
              {noticeText && notice && (
                <div
                  role="alert"
                  data-testid="nivara-notice"
                  data-notice-code={notice.code}
                  className={`mb-2.5 flex items-start gap-2.5 rounded-2xl border px-3 py-2.5 text-xs leading-relaxed ${
                    notice.code === 'voiceUnsupported' || notice.code === 'speechUnsupported' || notice.code === 'speechNoVoice'
                      ? 'border-sky-400/30 bg-sky-400/10 text-sky-100'
                      : 'border-amber-400/30 bg-amber-400/10 text-amber-100'
                  }`}
                >
                  {notice.code === 'voiceUnsupported' || notice.code === 'speechUnsupported' || notice.code === 'speechNoVoice' ? (
                    <InfoIcon size={16} className="mt-0.5 shrink-0" />
                  ) : (
                    <AlertIcon size={16} className="mt-0.5 shrink-0" />
                  )}
                  <p className="min-w-0 flex-1">{noticeText}</p>
                  <button
                    type="button"
                    onClick={clearNotice}
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-lg text-current/70 transition hover:bg-white/10 hover:text-current"
                    aria-label={ui.cancel}
                    title={ui.cancel}
                    data-testid="nivara-notice-dismiss"
                  >
                    <XIcon size={13} />
                  </button>
                </div>
              )}

              {showConsent && (
                <div
                  role="group"
                  aria-labelledby="nivara-consent-title"
                  data-testid="nivara-consent"
                  className="mb-2.5 rounded-2xl border border-sky-400/35 bg-gradient-to-br from-sky-400/12 to-indigo-400/8 p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-400/18 text-sky-200" aria-hidden="true">
                      <MicIcon size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 id="nivara-consent-title" className="font-display text-[15px] font-semibold text-[color:var(--text)]">
                        {ui.consentTitle}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{ui.consentBody}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          ref={consentAllowRef}
                          type="button"
                          onClick={handleAllow}
                          disabled={consentBusy}
                          className="btn btn-primary !px-3.5 !py-2 !text-xs"
                          data-testid="consent-allow"
                        >
                          {consentBusy ? (
                            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                          ) : (
                            <MicIcon size={14} />
                          )}
                          {ui.consentAllow}
                        </button>
                        <button type="button" onClick={handleTypeInstead} className="btn btn-ghost !px-3.5 !py-2 !text-xs" data-testid="consent-type">
                          {ui.consentType}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {!showConsent && (
                <>
                  <div className="mb-2.5 flex items-center gap-2">
                    <span className="hidden shrink-0 text-[10px] font-bold uppercase tracking-[0.12em] text-soft sm:inline">{ui.suggestionsLabel}</span>
                    <div className="no-scrollbar -mx-0.5 flex flex-1 gap-1.5 overflow-x-auto px-0.5 py-0.5" role="group" aria-label={ui.suggestionsLabel}>
                      {suggestions.map((question, index) => (
                        <button
                          key={question}
                          type="button"
                          onClick={() => handleSuggestion(question)}
                          className="chip !shrink-0 !py-1.5 !text-[11.5px]"
                          data-testid={`nivara-suggestion-${index}`}
                          lang={activeLang}
                        >
                          {question}
                        </button>
                      ))}
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="input-shell flex items-center gap-1.5 py-1.5 pe-1.5 ps-3.5" data-testid="nivara-form">
                    <label htmlFor="nivara-input" className="sr-only">
                      {ui.inputLabel}
                    </label>
                    <input
                      ref={inputRef}
                      id="nivara-input"
                      type="text"
                      value={draft}
                      onChange={(event) => handleDraftChange(event.target.value)}
                      placeholder={ui.placeholder}
                      dir={language.dir}
                      lang={activeLang}
                      aria-label={ui.inputLabel}
                      autoComplete="off"
                      enterKeyHint="send"
                      maxLength={320}
                      data-testid="nivara-input"
                      className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[color:var(--text)] outline-none placeholder:text-[color:var(--text-soft)]"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim()}
                      className="btn btn-primary !rounded-xl !px-3.5 !py-2.5 !text-xs"
                      aria-label={ui.send}
                      data-testid="nivara-send"
                    >
                      <SendIcon size={15} />
                      <span className="hidden sm:inline">{ui.send}</span>
                    </button>
                  </form>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={startVoice}
                      disabled={state === 'thinking'}
                      aria-pressed={state === 'listening'}
                      data-testid="nivara-mic"
                      data-listening={state === 'listening' ? 'true' : 'false'}
                      className={`btn !py-2 !text-xs ${
                        state === 'listening'
                          ? '!border-rose-400/45 !bg-rose-500/16 !text-rose-100 hover:!bg-rose-500/25'
                          : 'btn-ghost'
                      }`}
                    >
                      {state === 'listening' ? <MicOffIcon size={15} /> : <MicIcon size={15} />}
                      {state === 'listening' ? ui.micStop : ui.micStart}
                    </button>

                    {(state === 'listening' || state === 'thinking' || state === 'speaking') && (
                      <button
                        type="button"
                        onClick={cancelCurrent}
                        className="btn btn-ghost !py-2 !text-xs"
                        data-testid="nivara-cancel"
                      >
                        <StopIcon size={14} />
                        {ui.cancel}
                      </button>
                    )}

                    <span className="ms-auto hidden items-center gap-1.5 text-[10.5px] text-soft xl:inline-flex">
                      <ShieldIcon size={12} className="text-sky-300" />
                      Web Speech API · no audio stored
                    </span>
                  </div>
                </>
              )}

              <p
                className="mt-2.5 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-soft lg:hidden"
                data-testid="nivara-capability-line"
              >
                <InfoIcon size={12} className="mt-0.5 shrink-0" />
                <span>{capabilityLine}</span>
              </p>
            </div>
          </section>
        </div>
      </motion.div>
    </motion.div>
  );
}
