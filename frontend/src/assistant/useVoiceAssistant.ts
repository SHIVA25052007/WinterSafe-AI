import { useEffect, useRef, useState } from 'react';
import type { LocationInfo, UnitSystem } from '../types';
import { geocodeCity, locationFromGeocode, ApiClientError } from '../lib/api';
import { removeKey, readString, writeString, STORAGE_KEYS } from '../lib/storage';
import type { LoadResult } from '../hooks/useWeatherData';
import {
  composeAnswer,
  composeCityNotFound,
  composeFixedReply,
  composeGreeting,
} from './answers';
import { cityToLocation } from './cities';
import {
  browserDefaultLanguage,
  resolveLanguage,
  understand,
} from './nlu';
import {
  getLanguage,
  isLangCode,
  recognitionLangForSetting,
  type LangCode,
  type LanguageSetting,
} from './languages';
import {
  extractTranscript,
  getRecognitionCtor,
  getVoices,
  isRecognitionSupported,
  isSynthesisSupported,
  mapRecognitionError,
  permissionResultToNotice,
  pickVoice,
  requestMicrophonePermission,
  type Notice,
  type SpeechRecognitionLike,
} from './speech';
import { getUiStrings, type UiStrings } from './ui';

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  lang: LangCode;
  via?: 'voice' | 'text';
  kind?: 'greeting' | 'answer';
}

export type AssistantVisualState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy';
export type ConsentState = 'unknown' | 'granted';

export interface UseVoiceAssistantOptions {
  units: UnitSystem;
  ensureCurrent: () => Promise<LoadResult>;
  loadLocation: (location: LocationInfo) => Promise<LoadResult>;
}

export interface VoiceAssistantApi {
  isOpen: boolean;
  open: () => void;
  minimize: () => void;
  endConversation: () => void;
  messages: AssistantMessage[];
  state: AssistantVisualState;
  interimText: string;
  notice: Notice | null;
  clearNotice: () => void;
  showConsent: boolean;
  grantConsentAndStart: () => Promise<void>;
  declineConsent: () => void;
  startVoice: () => void;
  stopListening: () => void;
  pauseListening: () => void;
  cancelCurrent: () => void;
  submitText: (text: string) => void;
  langSetting: LanguageSetting;
  setLangSetting: (next: LanguageSetting) => void;
  activeLang: LangCode;
  ui: UiStrings;
  recognitionSupported: boolean;
  synthesisSupported: boolean;
  voicesLoaded: boolean;
  langHasVoice: boolean;
}

const IDLE_AFTER_HAPPY_MS = 1600;
const SPEECH_START_WATCHDOG_MS = 3200;
const FINAL_TRANSCRIPT_DELAY_MS = 480;

function loadLangSetting(): LanguageSetting {
  const raw = readString(STORAGE_KEYS.assistantLang);
  if (raw && (raw === 'auto' || isLangCode(raw))) return raw;
  return 'auto';
}

function loadConsent(): ConsentState {
  return readString(STORAGE_KEYS.assistantConsent) === 'granted' ? 'granted' : 'unknown';
}

function initialResolvedLang(setting: LanguageSetting): LangCode {
  return setting === 'auto' ? browserDefaultLanguage() : setting;
}

export function useVoiceAssistant(options: UseVoiceAssistantOptions): VoiceAssistantApi {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [state, setState] = useState<AssistantVisualState>('idle');
  const [interimText, setInterimText] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [showConsent, setShowConsent] = useState(false);
  const [langSetting, setLangSettingState] = useState<LanguageSetting>(() => loadLangSetting());
  const [activeLang, setActiveLang] = useState<LangCode>(() => initialResolvedLang(loadLangSetting()));
  const [consentState, setConsentState] = useState<ConsentState>(() => loadConsent());
  const [recognitionSupported] = useState<boolean>(() => isRecognitionSupported());
  const [synthesisSupported] = useState<boolean>(() => isSynthesisSupported());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => getVoices());
  const [voicesLoaded, setVoicesLoaded] = useState<boolean>(() => {
    // If voices are already synchronously available, we can report readiness immediately.
    return getVoices().length > 0;
  });

  // Refs mirror state so async browser callbacks always see the latest values.
  const messagesRef = useRef(messages);
  const stateRef = useRef(state);
  const noticeRef = useRef(notice);
  const activeLangRef = useRef(activeLang);
  const langSettingRef = useRef(langSetting);
  const consentRef = useRef<ConsentState>(consentState);
  const isOpenRef = useRef(isOpen);
  const voicesRef = useRef(voices);
  const speakingRef = useRef(false);
  voicesRef.current = voices;

  // Latest callbacks/options.
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const startRecognitionRef = useRef<() => void>(() => {});

  // Timers and speech objects.
  const idCounterRef = useRef(0);
  const turnTokenRef = useRef(0);
  const voiceSessionIdRef = useRef(0);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const latestTranscriptRef = useRef({ finalText: '', interimText: '', combined: '' });
  const finalizeTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechWatchdogRef = useRef<number | null>(null);

  const setStateSafe = (next: AssistantVisualState) => {
    stateRef.current = next;
    setState(next);
  };
  const setNoticeSafe = (next: Notice | null) => {
    noticeRef.current = next;
    setNotice(next);
  };
  const setMessagesSafe = (next: AssistantMessage[]) => {
    messagesRef.current = next;
    setMessages(next);
  };
  const setInterimSafe = (next: string) => {
    latestTranscriptRef.current = next
      ? { ...latestTranscriptRef.current, interimText: next }
      : latestTranscriptRef.current;
    setInterimText(next);
  };
  const appendMessage = (message: AssistantMessage) => {
    setMessagesSafe([...messagesRef.current, message]);
  };
  const nextId = () => {
    idCounterRef.current += 1;
    return `nivara-${idCounterRef.current}`;
  };

  const clearIdleTimer = () => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  };
  const clearFinalizeTimer = () => {
    if (finalizeTimerRef.current !== null) {
      window.clearTimeout(finalizeTimerRef.current);
      finalizeTimerRef.current = null;
    }
  };
  const clearOpenTimer = () => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  };
  const clearSpeechWatchdog = () => {
    if (speechWatchdogRef.current !== null) {
      window.clearTimeout(speechWatchdogRef.current);
      speechWatchdogRef.current = null;
    }
  };

  const disposeRecognition = () => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (!recognition) return;
    recognition.onstart = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    try {
      recognition.abort();
    } catch {
      // Ignore — the recognition instance may already be stopped.
    }
  };

  const cancelSpeech = () => {
    clearSpeechWatchdog();
    utteranceRef.current = null;
    speakingRef.current = false;
    if (synthesisSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  };

  const updateConsent = (next: ConsentState) => {
    consentRef.current = next;
    setConsentState(next);
    if (next === 'granted') writeString(STORAGE_KEYS.assistantConsent, 'granted');
    else removeKey(STORAGE_KEYS.assistantConsent);
  };

  const scheduleIdle = (delay = IDLE_AFTER_HAPPY_MS) => {
    clearIdleTimer();
    const token = turnTokenRef.current;
    idleTimerRef.current = window.setTimeout(() => {
      idleTimerRef.current = null;
      if (token === turnTokenRef.current && stateRef.current === 'happy') {
        setStateSafe('idle');
      }
    }, delay);
  };

  const haltAll = () => {
    clearOpenTimer();
    clearFinalizeTimer();
    clearIdleTimer();
    voiceSessionIdRef.current += 1;
    disposeRecognition();
    cancelSpeech();
    turnTokenRef.current += 1;
    latestTranscriptRef.current = { finalText: '', interimText: '', combined: '' };
    setInterimText('');
    setShowConsent(false);
    setStateSafe('idle');
  };

  // -------------------------------------------------------------------------
  // Answer delivery + speech synthesis
  // -------------------------------------------------------------------------

  const speakAnswer = (text: string, lang: LangCode, token: number) => {
    if (token !== turnTokenRef.current) return;
    if (!synthesisSupported) {
      setStateSafe('happy');
      scheduleIdle(1400);
      return;
    }
    const languageDef = getLanguage(lang);
    const availableVoices = voicesRef.current.length > 0 ? voicesRef.current : getVoices();
    const voice = pickVoice(availableVoices, languageDef);
    if (!voice) {
      // Never speak a reply in a mismatched voice; show the answer as text and explain.
      setNoticeSafe({ code: 'speechNoVoice' });
      setStateSafe('happy');
      scheduleIdle(1400);
      return;
    }

    cancelSpeech();
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = languageDef.bcp47;
      utterance.voice = voice;
      utterance.rate = 0.98;
      utterance.pitch = 1.06;
      utterance.volume = 1;
      utteranceRef.current = utterance;
      speakingRef.current = false;

      speechWatchdogRef.current = window.setTimeout(() => {
        speechWatchdogRef.current = null;
        if (utteranceRef.current !== utterance) return;
        // Synthesis never reported that it started — never fake the speaking state.
        utteranceRef.current = null;
        speakingRef.current = false;
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
        if (token !== turnTokenRef.current) return;
        setNoticeSafe({ code: 'speechFailed' });
        setStateSafe('happy');
        scheduleIdle(1400);
      }, SPEECH_START_WATCHDOG_MS);

      utterance.onstart = () => {
        if (utteranceRef.current !== utterance || token !== turnTokenRef.current) return;
        clearSpeechWatchdog();
        speakingRef.current = true;
        setStateSafe('speaking');
      };
      utterance.onend = () => {
        if (utteranceRef.current !== utterance) return;
        utteranceRef.current = null;
        speakingRef.current = false;
        clearSpeechWatchdog();
        if (token !== turnTokenRef.current) return;
        setStateSafe('happy');
        scheduleIdle();
      };
      utterance.onerror = (event) => {
        if (utteranceRef.current !== utterance) return;
        utteranceRef.current = null;
        speakingRef.current = false;
        clearSpeechWatchdog();
        if (token !== turnTokenRef.current) return;
        const reason = (event as SpeechSynthesisErrorEvent).error;
        if (reason === 'canceled' || reason === 'interrupted') {
          setStateSafe('idle');
          return;
        }
        setNoticeSafe({ code: 'speechFailed' });
        setStateSafe('happy');
        scheduleIdle(1400);
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      clearSpeechWatchdog();
      utteranceRef.current = null;
      speakingRef.current = false;
      if (token === turnTokenRef.current) {
        setNoticeSafe({ code: 'speechFailed' });
        setStateSafe('happy');
        scheduleIdle(1400);
      }
    }
  };

  const deliverAnswer = (answer: string, lang: LangCode, token: number) => {
    if (token !== turnTokenRef.current) return;
    appendMessage({ id: nextId(), role: 'assistant', text: answer, lang, kind: 'answer' });
    speakAnswer(answer, lang, token);
  };

  // -------------------------------------------------------------------------
  // Question resolution (live weather + risk engine)
  // -------------------------------------------------------------------------

  const runTurn = async (text: string, lang: LangCode, token: number) => {
    const plan = understand(text, { selected: langSettingRef.current, forcedLang: lang });
    if (plan.intent === 'unknown') {
      deliverAnswer(composeFixedReply(lang, 'askClarify'), lang, token);
      return;
    }

    let result: LoadResult;
    try {
      if (plan.city) {
        result = await optionsRef.current.loadLocation(cityToLocation(plan.city));
      } else if (plan.cityQuery) {
        let places;
        try {
          places = await geocodeCity(plan.cityQuery);
        } catch (error) {
          if (error instanceof ApiClientError && error.kind === 'aborted') return;
          if (token !== turnTokenRef.current) return;
          deliverAnswer(composeFixedReply(lang, 'serviceError'), lang, token);
          return;
        }
        if (token !== turnTokenRef.current) return;
        if (places.length === 0) {
          deliverAnswer(composeCityNotFound(lang, plan.cityQuery), lang, token);
          return;
        }
        result = await optionsRef.current.loadLocation(locationFromGeocode(places[0]));
      } else {
        result = await optionsRef.current.ensureCurrent();
      }
    } catch {
      if (token !== turnTokenRef.current) return;
      deliverAnswer(composeFixedReply(lang, 'serviceError'), lang, token);
      return;
    }

    if (token !== turnTokenRef.current) return;
    if (!result.ok && result.kind === 'aborted') {
      // Another refresh superseded our load while this question was still active — use current data.
      result = await optionsRef.current.ensureCurrent();
      if (token !== turnTokenRef.current) return;
    }
    if (!result.ok) {
      deliverAnswer(composeFixedReply(lang, 'serviceError'), lang, token);
      return;
    }

    const answer = composeAnswer(
      plan,
      {
        locationName: result.data.location.name,
        forecast: result.data.forecast,
        risk: result.data.risk,
        riskError: result.data.riskError,
      },
      optionsRef.current.units,
    );
    deliverAnswer(answer, lang, token);
  };

  // -------------------------------------------------------------------------
  // Submission (voice or typed) and speech recognition
  // -------------------------------------------------------------------------

  const submitTranscript = (rawText: string, via: 'voice' | 'text') => {
    const text = rawText.replace(/\s+/g, ' ').trim();
    if (!text) return;

    voiceSessionIdRef.current += 1;
    clearFinalizeTimer();
    disposeRecognition();
    clearIdleTimer();
    cancelSpeech();
    setInterimText('');
    latestTranscriptRef.current = { finalText: '', interimText: '', combined: '' };

    const token = turnTokenRef.current + 1;
    turnTokenRef.current = token;

    const resolved = resolveLanguage(text, langSettingRef.current);
    const lang = resolved.lang;
    activeLangRef.current = lang;
    setActiveLang(lang);

    setNoticeSafe(null);
    setShowConsent(false);
    appendMessage({ id: nextId(), role: 'user', text, lang, via });
    setStateSafe('thinking');
    void runTurn(text, lang, token);
  };

  const finalizeFromVoice = (session: number, text: string) => {
    if (session !== voiceSessionIdRef.current) return;
    voiceSessionIdRef.current += 1;
    clearFinalizeTimer();
    disposeRecognition();
    setInterimText('');
    if (!text.trim()) {
      setStateSafe('idle');
      return;
    }
    submitTranscript(text, 'voice');
  };

  const startRecognition = () => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setNoticeSafe({ code: 'voiceUnsupported' });
      return;
    }
    clearIdleTimer();
    clearFinalizeTimer();
    disposeRecognition();
    cancelSpeech();
    setNoticeSafe(null);
    setShowConsent(false);
    setInterimText('');
    latestTranscriptRef.current = { finalText: '', interimText: '', combined: '' };

    const session = voiceSessionIdRef.current + 1;
    voiceSessionIdRef.current = session;

    let recognition: SpeechRecognitionLike;
    try {
      recognition = new Ctor();
    } catch {
      setNoticeSafe({ code: 'recognitionGeneric' });
      setStateSafe('idle');
      return;
    }
    recognitionRef.current = recognition;
    recognition.lang = recognitionLangForSetting(langSettingRef.current);
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      if (session !== voiceSessionIdRef.current || recognitionRef.current !== recognition) return;
      setStateSafe('listening');
    };

    recognition.onresult = (event) => {
      if (session !== voiceSessionIdRef.current || recognitionRef.current !== recognition) return;
      const transcript = extractTranscript(event);
      latestTranscriptRef.current = transcript;
      setInterimSafe(transcript.interimText || transcript.finalText);
      if (transcript.finalText) {
        clearFinalizeTimer();
        finalizeTimerRef.current = window.setTimeout(() => {
          finalizeTimerRef.current = null;
          if (session !== voiceSessionIdRef.current) return;
          const latest = latestTranscriptRef.current;
          finalizeFromVoice(session, latest.finalText || latest.combined);
        }, FINAL_TRANSCRIPT_DELAY_MS);
      }
    };

    recognition.onerror = (event) => {
      if (session !== voiceSessionIdRef.current || recognitionRef.current !== recognition) return;
      voiceSessionIdRef.current += 1;
      clearFinalizeTimer();
      disposeRecognition();
      setInterimText('');
      latestTranscriptRef.current = { finalText: '', interimText: '', combined: '' };
      const mapped = mapRecognitionError(event.error);
      if (mapped) {
        setNoticeSafe(mapped);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          // The browser blocked the microphone even though we had consent stored.
          updateConsent('unknown');
        }
      }
      setStateSafe('idle');
    };

    recognition.onend = () => {
      if (session !== voiceSessionIdRef.current || recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      clearFinalizeTimer();
      const latest = latestTranscriptRef.current;
      if (latest.combined) {
        finalizeFromVoice(session, latest.combined);
      } else {
        setInterimText('');
        setStateSafe('idle');
        if (!noticeRef.current) setNoticeSafe({ code: 'recognitionNoSpeech' });
      }
    };

    setStateSafe('listening');
    try {
      recognition.start();
    } catch {
      voiceSessionIdRef.current += 1;
      disposeRecognition();
      setInterimText('');
      setStateSafe('idle');
      setNoticeSafe({ code: 'recognitionGeneric' });
    }
  };
  startRecognitionRef.current = startRecognition;

  // -------------------------------------------------------------------------
  // Public controls
  // -------------------------------------------------------------------------

  const open = () => {
    if (isOpenRef.current) return;
    isOpenRef.current = true;
    setIsOpen(true);
    setNoticeSafe(null);
    setShowConsent(false);
    const lang = activeLangRef.current;
    if (messagesRef.current.length === 0) {
      appendMessage({ id: nextId(), role: 'assistant', text: composeGreeting(lang), lang, kind: 'greeting' });
    }
    if (consentRef.current === 'granted' && recognitionSupported) {
      clearOpenTimer();
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        if (isOpenRef.current && consentRef.current === 'granted' && stateRef.current === 'idle') {
          startRecognitionRef.current();
        }
      }, 420);
    }
  };

  const minimize = () => {
    isOpenRef.current = false;
    setIsOpen(false);
    setNoticeSafe(null);
    haltAll();
  };

  const endConversation = () => {
    isOpenRef.current = false;
    setIsOpen(false);
    setNoticeSafe(null);
    haltAll();
    setMessagesSafe([]);
  };

  const startVoice = () => {
    clearIdleTimer();
    setNoticeSafe(null);
    if (!recognitionSupported) {
      setNoticeSafe({ code: 'voiceUnsupported' });
      return;
    }
    if (stateRef.current === 'listening') {
      stopListening();
      return;
    }
    if (consentRef.current !== 'granted') {
      setShowConsent(true);
      return;
    }
    startRecognition();
  };

  const grantConsentAndStart = async () => {
    setNoticeSafe(null);
    if (!recognitionSupported) {
      setShowConsent(false);
      setNoticeSafe({ code: 'voiceUnsupported' });
      return;
    }
    const permission = await requestMicrophonePermission();
    if (permission === 'denied' || permission === 'missing' || permission === 'error') {
      setShowConsent(false);
      setNoticeSafe(permissionResultToNotice(permission));
      setStateSafe('idle');
      return;
    }
    updateConsent('granted');
    setShowConsent(false);
    startRecognitionRef.current();
  };

  const declineConsent = () => {
    setShowConsent(false);
  };

  const stopListening = () => {
    if (stateRef.current !== 'listening') return;
    const session = voiceSessionIdRef.current;
    const text = latestTranscriptRef.current.combined;
    if (text) {
      finalizeFromVoice(session, text);
    } else {
      voiceSessionIdRef.current += 1;
      clearFinalizeTimer();
      disposeRecognition();
      setInterimText('');
      latestTranscriptRef.current = { finalText: '', interimText: '', combined: '' };
      setStateSafe('idle');
    }
  };

  /** Silently stop listening without submitting (used when the user starts typing). */
  const pauseListening = () => {
    if (stateRef.current !== 'listening') return;
    voiceSessionIdRef.current += 1;
    clearFinalizeTimer();
    disposeRecognition();
    setInterimText('');
    latestTranscriptRef.current = { finalText: '', interimText: '', combined: '' };
    setStateSafe('idle');
  };

  const cancelCurrent = () => {
    const current = stateRef.current;
    if (current === 'listening') {
      voiceSessionIdRef.current += 1;
      clearFinalizeTimer();
      disposeRecognition();
      setInterimText('');
      latestTranscriptRef.current = { finalText: '', interimText: '', combined: '' };
      setStateSafe('idle');
    } else if (current === 'thinking') {
      turnTokenRef.current += 1;
      setInterimText('');
      setStateSafe('idle');
    } else if (current === 'speaking' || current === 'happy') {
      turnTokenRef.current += 1;
      clearIdleTimer();
      cancelSpeech();
      setStateSafe('idle');
    }
  };

  const submitText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    submitTranscript(trimmed, 'text');
  };

  const setLangSetting = (next: LanguageSetting) => {
    langSettingRef.current = next;
    setLangSettingState(next);
    writeString(STORAGE_KEYS.assistantLang, next);
    const resolved = next === 'auto' ? browserDefaultLanguage() : next;
    activeLangRef.current = resolved;
    setActiveLang(resolved);
    setNoticeSafe(null);

    if (stateRef.current === 'listening') {
      voiceSessionIdRef.current += 1;
      clearFinalizeTimer();
      disposeRecognition();
      setInterimText('');
      latestTranscriptRef.current = { finalText: '', interimText: '', combined: '' };
      setStateSafe('idle');
    } else if (stateRef.current === 'speaking' || stateRef.current === 'happy') {
      turnTokenRef.current += 1;
      clearIdleTimer();
      cancelSpeech();
      setStateSafe('idle');
    }

    const existing = messagesRef.current;
    const hasGreeting = existing.some((m) => m.role === 'assistant' && m.kind === 'greeting');
    if (hasGreeting) {
      // Refresh the greeting in the newly selected language while keeping the conversation history.
      const greetingText = composeGreeting(resolved);
      setMessagesSafe(
        existing.map((m) =>
          m.role === 'assistant' && m.kind === 'greeting'
            ? { ...m, text: greetingText, lang: resolved }
            : m,
        ),
      );
    }
  };

  // -------------------------------------------------------------------------
  // Voice inventory + lifecycle
  // -------------------------------------------------------------------------

  useEffect(() => {
    if (!synthesisSupported) return undefined;
    let cancelled = false;
    const update = () => {
      if (cancelled) return;
      const list = getVoices();
      setVoices(list);
      if (list.length > 0) setVoicesLoaded(true);
    };
    update();
    let synth: SpeechSynthesis | null = null;
    try {
      synth = window.speechSynthesis;
      synth.addEventListener?.('voiceschanged', update);
    } catch {
      synth = null;
    }
    const t1 = window.setTimeout(update, 400);
    const t2 = window.setTimeout(() => {
      update();
      if (!cancelled) setVoicesLoaded(true);
    }, 1800);
    return () => {
      cancelled = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      try {
        synth?.removeEventListener?.('voiceschanged', update);
      } catch {
        // ignore
      }
    };
  }, [synthesisSupported]);

  useEffect(() => {
    return () => {
      clearOpenTimer();
      clearFinalizeTimer();
      clearIdleTimer();
      voiceSessionIdRef.current += 1;
      turnTokenRef.current += 1;
      disposeRecognition();
      cancelSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const languageDef = getLanguage(activeLang);
  const availableVoices = voices.length > 0 ? voices : getVoices();
  const langHasVoice = pickVoice(availableVoices, languageDef) !== null;

  return {
    isOpen,
    open,
    minimize,
    endConversation,
    messages,
    state,
    interimText,
    notice,
    clearNotice: () => setNoticeSafe(null),
    showConsent,
    grantConsentAndStart,
    declineConsent,
    startVoice,
    stopListening,
    pauseListening,
    cancelCurrent,
    submitText,
    langSetting,
    setLangSetting,
    activeLang,
    ui: getUiStrings(activeLang),
    recognitionSupported,
    synthesisSupported,
    voicesLoaded,
    langHasVoice,
  };
}
