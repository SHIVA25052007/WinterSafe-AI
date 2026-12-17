import { describe, expect, it } from 'vitest';
import { LANGUAGES, langCodeFromTag, recognitionLangForSetting } from '../src/assistant/languages';
import { detectTextLanguage, understand } from '../src/assistant/nlu';

describe('Nivara language configuration', () => {
  it('includes all 13 authored languages and supports regional browser tags', () => {
    expect(LANGUAGES.map((language) => language.code)).toEqual([
      'en', 'hi', 'kn', 'te', 'ta', 'fr', 'es', 'de', 'pt', 'ar', 'ja', 'ko', 'zh',
    ]);
    expect(langCodeFromTag('zh-Hant-TW')).toBe('zh');
    expect(langCodeFromTag('pt_BR')).toBe('pt');
    expect(recognitionLangForSetting('auto', 'hi-IN')).toBe('hi-IN');
    expect(recognitionLangForSetting('auto', 'xx-YY')).toBe('en-US');
  });

  it('detects distinct writing systems and strong Spanish markers', () => {
    expect(detectTextLanguage('क्या कल बारिश होगी?', 'en').lang).toBe('hi');
    expect(detectTextLanguage('ನಾಳೆ ಮಳೆ ಬರುತ್ತದೆಯೇ?', 'en').lang).toBe('kn');
    expect(detectTextLanguage('రేపు వర్షం పడుతుందా?', 'en').lang).toBe('te');
    expect(detectTextLanguage('நாளை மழை பெய்யுமா?', 'en').lang).toBe('ta');
    expect(detectTextLanguage('هل ستمطر غداً؟', 'en').lang).toBe('ar');
    expect(detectTextLanguage('明日は雨ですか', 'en').lang).toBe('ja');
    expect(detectTextLanguage('내일 비가 와요?', 'en').lang).toBe('ko');
    expect(detectTextLanguage('明天会下雨吗？', 'en').lang).toBe('zh');
    expect(detectTextLanguage('¿Lloverá mañana?', 'en').lang).toBe('es');
    // Plain Latin words are ambiguous; use the browser language instead of pretending detection.
    expect(detectTextLanguage('Will it rain tomorrow?', 'de').lang).toBe('de');
  });
});

describe('deterministic weather intent matching', () => {
  const understandIn = (text: string, selected: 'auto' | 'en' | 'hi' | 'kn' | 'te' | 'ta' | 'fr' | 'es' | 'de' | 'pt' | 'ar' | 'ja' | 'ko' | 'zh' = 'en') =>
    understand(text, { selected, browserLanguage: 'en-US' });

  it.each([
    ['What is the weather in Bengaluru?', 'weather_now'],
    ['Will it rain tomorrow?', 'rain'],
    ['Is it safe to travel today?', 'travel'],
    ['What is the temperature in London?', 'temperature'],
    ['Should I carry an umbrella?', 'umbrella'],
    ["Explain today's weather", 'explain'],
    ['Give me safety recommendations', 'safety'],
  ] as const)('maps common English query "%s" to %s', (text, intent) => {
    expect(understandIn(text).intent).toBe(intent);
  });

  it('prioritizes umbrella over rain and extracts a tomorrow window', () => {
    const plan = understandIn('Should I take an umbrella if it rains tomorrow in London?');
    expect(plan.intent).toBe('umbrella');
    expect(plan.when).toBe('tomorrow');
    expect(plan.city?.name).toBe('London');
  });

  it('resolves known cities across scripts without geocoding', () => {
    expect(understandIn('What is the weather in ಬೆಂಗಳೂರು?').city?.name).toBe('Bengaluru');
    expect(understandIn('¿Qué tiempo hace en Londres?', 'es').city?.name).toBe('London');
    expect(understandIn('明日の東京の天気は？', 'ja').city?.name).toBe('Tokyo');
  });

  it('extracts unknown cities for Open-Meteo geocoding and leaves safety intents alone', () => {
    const customPlace = understandIn('Will it rain tomorrow in Trondheim?');
    expect(customPlace.intent).toBe('rain');
    expect(customPlace.city).toBeNull();
    expect(customPlace.cityQuery?.toLowerCase()).toContain('trondheim');

    const safety = understandIn('Is it safe to travel in Trondheim?');
    expect(safety.intent).toBe('travel');
    expect(safety.cityQuery?.toLowerCase()).toContain('trondheim');
  });

  it('returns unknown for unrelated requests so Nivara can clarify honestly', () => {
    expect(understandIn('Tell me a joke').intent).toBe('unknown');
    expect(understandIn('').intent).toBe('unknown');
  });

  it('uses the selected language and detects authored non-Latin questions in auto mode', () => {
    expect(understandIn('What is the weather?', 'hi').lang).toBe('hi');
    const hindi = understandIn('कल दिल्ली में बारिश होगी?', 'auto');
    expect(hindi.lang).toBe('hi');
    expect(hindi.languageWasDetected).toBe(true);
    expect(hindi.city?.name).toBe('New Delhi');
  });
});
