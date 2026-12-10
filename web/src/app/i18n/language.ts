import { EN, TranslationKey } from './en';
import { ES } from './es';

export type Language = 'EN' | 'ES';

/** The BCP 47 locale each language uses for date formatting. */
export const LOCALE_BY_LANGUAGE: Record<Language, string> = { EN: 'en-US', ES: 'es' };

/** `spanish` is a parameter so a test can pass a dictionary with a missing key. */
export function resolveText(
  language: Language,
  key: TranslationKey,
  spanish: Partial<Record<TranslationKey, string>> = ES,
): string {
  return language === 'ES' ? (spanish[key] ?? EN[key]) : EN[key];
}
