export type LangCode = 'en' | 'hi' | 'kn' | 'te' | 'ta' | 'fr' | 'es' | 'de' | 'pt' | 'ar' | 'ja' | 'ko' | 'zh';
export type LanguageSetting = LangCode | 'auto';

export interface LanguageDef {
  code: LangCode;
  bcp47: string;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
  short: string;
}

/** The 13 interface and response languages Nivara is authored for. */
export const LANGUAGES: LanguageDef[] = [
  { code: 'en', bcp47: 'en-US', nativeName: 'English', englishName: 'English', dir: 'ltr', short: 'EN' },
  { code: 'hi', bcp47: 'hi-IN', nativeName: 'हिन्दी', englishName: 'Hindi', dir: 'ltr', short: 'हि' },
  { code: 'kn', bcp47: 'kn-IN', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', dir: 'ltr', short: 'ಕ' },
  { code: 'te', bcp47: 'te-IN', nativeName: 'తెలుగు', englishName: 'Telugu', dir: 'ltr', short: 'తె' },
  { code: 'ta', bcp47: 'ta-IN', nativeName: 'தமிழ்', englishName: 'Tamil', dir: 'ltr', short: 'த' },
  { code: 'fr', bcp47: 'fr-FR', nativeName: 'Français', englishName: 'French', dir: 'ltr', short: 'FR' },
  { code: 'es', bcp47: 'es-ES', nativeName: 'Español', englishName: 'Spanish', dir: 'ltr', short: 'ES' },
  { code: 'de', bcp47: 'de-DE', nativeName: 'Deutsch', englishName: 'German', dir: 'ltr', short: 'DE' },
  { code: 'pt', bcp47: 'pt-BR', nativeName: 'Português', englishName: 'Portuguese', dir: 'ltr', short: 'PT' },
  { code: 'ar', bcp47: 'ar-SA', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl', short: 'AR' },
  { code: 'ja', bcp47: 'ja-JP', nativeName: '日本語', englishName: 'Japanese', dir: 'ltr', short: 'JA' },
  { code: 'ko', bcp47: 'ko-KR', nativeName: '한국어', englishName: 'Korean', dir: 'ltr', short: 'KO' },
  { code: 'zh', bcp47: 'zh-CN', nativeName: '中文（简体）', englishName: 'Chinese (Simplified)', dir: 'ltr', short: '中' },
];

export const LANG_CODES: LangCode[] = LANGUAGES.map((l) => l.code);

const BY_CODE = new Map<string, LanguageDef>(LANGUAGES.map((l) => [l.code, l]));

export function getLanguage(code: LangCode): LanguageDef {
  return BY_CODE.get(code) ?? LANGUAGES[0];
}

export function isLangCode(value: unknown): value is LangCode {
  return typeof value === 'string' && BY_CODE.has(value);
}

/** Map a BCP-47 tag such as `hi-IN` or `pt-BR` to one of the authored languages. */
export function langCodeFromTag(tag: string | null | undefined): LangCode | null {
  if (!tag) return null;
  const lower = tag.toLowerCase();
  if (lower.startsWith('zh')) return 'zh';
  const base = lower.split(/[-_]/)[0];
  return isLangCode(base) ? base : null;
}

/** Recognition language for the "Auto" option: browser UI language when authored, else English. */
export function recognitionLangForSetting(setting: LanguageSetting, navigatorLanguage?: string): string {
  if (setting === 'auto') {
    const code = langCodeFromTag(navigatorLanguage ?? (typeof navigator !== 'undefined' ? navigator.language : 'en'));
    return getLanguage(code ?? 'en').bcp47;
  }
  return getLanguage(setting).bcp47;
}

export const AUTO_LANGUAGE_INFO = {
  code: 'auto' as const,
  bcp47: '',
  nativeName: 'Auto-detect',
  englishName: 'Auto-detect',
  dir: 'ltr' as const,
  short: 'A',
};
