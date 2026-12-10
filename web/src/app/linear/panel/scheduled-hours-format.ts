import { interpolate } from '../../i18n/interpolate';
import { LOCALE_BY_LANGUAGE, Language, resolveText } from '../../i18n/language';

const MAX_HOUR_DECIMALS = 2;

export interface ScheduledHours {
  readonly hours: number;
  readonly blocks: number;
}

/** `2 h`, `2.5 h`, `2,5 h` in Spanish. */
export function formatHours(hours: number, language: Language): string {
  const formatted = new Intl.NumberFormat(LOCALE_BY_LANGUAGE[language], {
    maximumFractionDigits: MAX_HOUR_DECIMALS,
  }).format(hours);
  return interpolate(resolveText(language, 'links.hours'), { hours: formatted });
}
