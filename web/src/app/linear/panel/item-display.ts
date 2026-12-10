import { TranslationKey } from '../../i18n/en';
import { LOCALE_BY_LANGUAGE, Language, resolveText } from '../../i18n/language';
import { interpolate } from '../../i18n/interpolate';
import { IsoDate, parseIsoDate } from '../../ui/date-picker/plain-date';
import { LinearLabel } from '../linear-item.model';

export type DueState = 'NONE' | 'OVERDUE' | 'UPCOMING';

const MAX_POINT_DECIMALS = 1;

/** `todayIso` is the app-zone day the caller passes, so a due date equal to it is not overdue. */
export function dueState(dueDate: IsoDate | null, todayIso: IsoDate): DueState {
  if (dueDate === null) return 'NONE';
  return dueDate < todayIso ? 'OVERDUE' : 'UPCOMING';
}

export function labelSummary(labels: readonly LinearLabel[]): {
  first: string | null;
  remaining: number;
} {
  return { first: labels[0]?.name ?? null, remaining: Math.max(labels.length - 1, 0) };
}

export const showEffort = (estimate: number | null): estimate is number =>
  estimate !== null && estimate > 0;

/** `1 pt`, `2 pts`, `2,5 pts` in Spanish. */
export function formatPoints(points: number, language: Language): string {
  const key = points === 1 ? 'linear.effort.one' : 'linear.effort.other';
  const formatted = new Intl.NumberFormat(LOCALE_BY_LANGUAGE[language], {
    maximumFractionDigits: MAX_POINT_DECIMALS,
  }).format(points);
  return interpolate(resolveText(language, key), { points: formatted });
}

/** `Dec 9`, or `Dec 9, 2027` when the year is not the one of `todayIso`. */
export function formatShortDate(iso: IsoDate, todayIso: IsoDate, language: Language): string {
  const date = parseIsoDate(iso);
  if (date === null) return iso;
  const currentYear = parseIsoDate(todayIso)?.year;
  const key = date.year === currentYear ? 'linear.dateShort' : 'linear.dateShortYear';
  return interpolate(resolveText(language, key), {
    month: resolveText(language, `calendar.month.${date.month}` as TranslationKey),
    day: date.day,
    year: date.year,
  });
}
