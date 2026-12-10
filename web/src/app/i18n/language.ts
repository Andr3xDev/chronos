import { EN, TranslationKey } from './en';
import { ES } from './es';

export type Language = 'EN' | 'ES';

/** `spanish` is a parameter so a test can pass a dictionary with a missing key. */
export function resolveText(
  language: Language,
  key: TranslationKey,
  spanish: Partial<Record<TranslationKey, string>> = ES,
): string {
  return language === 'ES' ? (spanish[key] ?? EN[key]) : EN[key];
}
