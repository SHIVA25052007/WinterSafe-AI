import { getLanguage, type LangCode, type LanguageDef } from './languages';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((event: Event) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((event: Event) => void) | null;
  onaudiostart?: ((event: Event) => void) | null;
}

export interface SpeechRecognitionCtor {
  new (): SpeechRecognitionLike;
}

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
};

export function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export function isSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined';
}

export function getVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    return window.speechSynthesis.getVoices() ?? [];
  } catch {
    return [];
  }
}

function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/_/g, '-');
}

/** Score how well a synthesis voice matches a BCP-47 language tag (0 = no match). */
export function voiceMatchScore(voice: Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'default'>, bcp47: string): number {
  const target = normalizeTag(bcp47);
  const voiceLang = normalizeTag(voice.lang || '');
  if (!voiceLang) return 0;
  const targetBase = target.split('-')[0];
  const voiceBase = voiceLang.split('-')[0];
  if (voiceLang === target) {
    return 3 + (voice.localService ? 0.5 : 0) + (voice.default ? 0.25 : 0);
  }
  if (voiceBase === targetBase) {
    // Chinese tags distinguish scripts/regions; zh-CN should not pick zh-TW if avoidable, but still counts as a match.
    return 2 + (voice.localService ? 0.5 : 0) + (voice.default ? 0.25 : 0);
  }
  return 0;
}

/** Pick the best installed voice for a language, or null when none matches. */
export function pickVoice(
  voices: Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'default' | 'name'>[],
  lang: LanguageDef,
): SpeechSynthesisVoice | null {
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = 0;
  for (const voice of voices) {
    const score = voiceMatchScore(voice, lang.bcp47);
    if (score > bestScore) {
      best = voice as SpeechSynthesisVoice;
      bestScore = score;
    }
  }
  return best;
}

export function hasVoiceForLang(
  voices: Pick<SpeechSynthesisVoice, 'lang'>[],
  langCode: LangCode,
): boolean {
  return pickVoice(voices as SpeechSynthesisVoice[], getLanguage(langCode)) !== null;
}

export type CapabilityNoticeCode = 'voiceUnsupported' | 'speechUnsupported' | 'speechNoVoice';

export type NoticeCode =
  | 'micDenied'
  | 'micMissing'
  | 'micError'
  | 'recognitionNetwork'
  | 'recognitionNoSpeech'
  | 'recognitionLanguage'
  | 'recognitionGeneric'
  | 'speechFailed'
  | CapabilityNoticeCode;

export interface Notice {
  code: NoticeCode;
  detail?: string;
}

export function mapRecognitionError(error: string): Notice | null {
  switch (error) {
    case 'aborted':
      return null;
    case 'no-speech':
      return { code: 'recognitionNoSpeech' };
    case 'not-allowed':
    case 'service-not-allowed':
      return { code: 'micDenied' };
    case 'network':
      return { code: 'recognitionNetwork' };
    case 'language-not-supported':
      return { code: 'recognitionLanguage' };
    case 'audio-capture':
      return { code: 'micMissing' };
    default:
      return { code: 'recognitionGeneric', detail: error };
  }
}

/**
 * Ask the browser for microphone access explicitly before starting speech
 * recognition. The temporary stream is stopped immediately; no audio is kept.
 */
export async function requestMicrophonePermission(): Promise<'granted' | 'unsupported' | 'denied' | 'missing' | 'error'> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return 'unsupported';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    for (const track of stream.getTracks()) track.stop();
    return 'granted';
  } catch (error) {
    const name = error instanceof DOMException ? error.name : (error as { name?: string } | null)?.name ?? '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') return 'denied';
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return 'missing';
    return 'error';
  }
}

export function permissionResultToNotice(result: 'denied' | 'missing' | 'error'): Notice {
  if (result === 'denied') return { code: 'micDenied' };
  if (result === 'missing') return { code: 'micMissing' };
  return { code: 'micError' };
}

/** Flatten a SpeechRecognition event into final and interim transcript pieces. */
export function extractTranscript(event: SpeechRecognitionEventLike): {
  finalText: string;
  interimText: string;
  combined: string;
} {
  const finalParts: string[] = [];
  const interimParts: string[] = [];
  const results = event?.results;
  if (!results) return { finalText: '', interimText: '', combined: '' };
  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    if (!result || result.length === 0) continue;
    const text = (result[0]?.transcript ?? '').trim();
    if (!text) continue;
    if (result.isFinal) finalParts.push(text);
    else interimParts.push(text);
  }
  const finalText = finalParts.join(' ').replace(/\s+/g, ' ').trim();
  const interimText = interimParts.join(' ').replace(/\s+/g, ' ').trim();
  return { finalText, interimText, combined: `${finalText} ${interimText}`.trim() };
}
