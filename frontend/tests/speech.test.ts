import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getLanguage } from '../src/assistant/languages';
import {
  extractTranscript,
  getRecognitionCtor,
  hasVoiceForLang,
  mapRecognitionError,
  permissionResultToNotice,
  pickVoice,
  requestMicrophonePermission,
  voiceMatchScore,
} from '../src/assistant/speech';

class RecognitionStub {
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();
  onstart: ((event: Event) => void) | null = null;
  onresult: ((event: never) => void) | null = null;
  onerror: ((event: never) => void) | null = null;
  onend: ((event: Event) => void) | null = null;
}

const voice = (lang: string, localService = true, isDefault = false) => ({
  lang,
  localService,
  default: isDefault,
  name: `${lang} voice`,
}) as SpeechSynthesisVoice;

describe('browser speech capability helpers', () => {
  beforeEach(() => {
    delete (window as Window & { SpeechRecognition?: unknown }).SpeechRecognition;
    delete (window as Window & { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
  });

  it('detects native and prefixed recognition constructors', () => {
    expect(getRecognitionCtor()).toBeNull();
    (window as Window & { SpeechRecognition?: unknown }).SpeechRecognition = RecognitionStub;
    expect(getRecognitionCtor()).toBe(RecognitionStub);
    delete (window as Window & { SpeechRecognition?: unknown }).SpeechRecognition;
    (window as Window & { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition = RecognitionStub;
    expect(getRecognitionCtor()).toBe(RecognitionStub);
  });

  it('prefers exact voice tags and identifies genuinely unavailable languages', () => {
    const voices = [voice('en-GB'), voice('en-US', true, true), voice('hi-IN')];
    expect(voiceMatchScore(voices[1]!, 'en-US')).toBeGreaterThan(voiceMatchScore(voices[0]!, 'en-US'));
    expect(pickVoice(voices, getLanguage('hi'))).toBe(voices[2]);
    expect(hasVoiceForLang(voices, 'hi')).toBe(true);
    expect(hasVoiceForLang(voices, 'kn')).toBe(false);
  });

  it('maps browser recognition failures to honest notices', () => {
    expect(mapRecognitionError('aborted')).toBeNull();
    expect(mapRecognitionError('not-allowed')?.code).toBe('micDenied');
    expect(mapRecognitionError('no-speech')?.code).toBe('recognitionNoSpeech');
    expect(mapRecognitionError('network')?.code).toBe('recognitionNetwork');
    expect(mapRecognitionError('language-not-supported')?.code).toBe('recognitionLanguage');
    expect(permissionResultToNotice('missing').code).toBe('micMissing');
  });

  it('combines only non-empty final and interim transcripts', () => {
    const event = {
      resultIndex: 0,
      results: [
        { isFinal: true, length: 1, 0: { transcript: '  Will it rain', confidence: 0.9 } },
        { isFinal: false, length: 1, 0: { transcript: ' tomorrow? ', confidence: 0.8 } },
      ],
    };
    expect(extractTranscript(event)).toEqual({
      finalText: 'Will it rain',
      interimText: 'tomorrow?',
      combined: 'Will it rain tomorrow?',
    });
  });

  it('requests a microphone stream only on explicit permission flow and stops tracks immediately', async () => {
    const stop = vi.fn();
    const getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] });
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
    await expect(requestMicrophonePermission()).resolves.toBe('granted');
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(stop).toHaveBeenCalledOnce();

    getUserMedia.mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'));
    await expect(requestMicrophonePermission()).resolves.toBe('denied');
  });
});
