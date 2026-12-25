import i18n from '../shared/i18n/config';

// Demo rows keep both languages. The right one is picked when a row is read, so
// switching language in the header switches the data as well.

type Language = 'ar' | 'en';
type TwoLanguages = Record<Language, string>;

/** Typed as string because that is what every reader gets back. */
export function t2(ar: string, en: string): string {
  return { ar, en } satisfies TwoLanguages as unknown as string;
}

function isTwoLanguages(value: unknown): value is TwoLanguages {
  if (typeof value !== 'object' || value === null) return false;
  const keys = Object.keys(value);
  return keys.length === 2 && 'ar' in value && 'en' in value;
}

export function inLanguage(value: unknown, language: Language): unknown {
  if (isTwoLanguages(value)) return value[language];
  if (Array.isArray(value)) return value.map((item) => inLanguage(item, language));
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, inLanguage(v, language)]));
  }
  return value;
}

export const inCurrentLanguage = (value: unknown) => inLanguage(value, i18n.language.startsWith('ar') ? 'ar' : 'en');
