import { APP_UTC_OFFSET_MINUTES } from '../../shared/app-time-zone';
import { IsoDate, parseIsoDate, toIsoDate } from '../../ui/date-picker/plain-date';

export const MINUTES_PER_DAY = 1440;
export const MS_PER_MINUTE = 60_000;
export const MS_PER_DAY = MINUTES_PER_DAY * MS_PER_MINUTE;
const OFFSET_MS = APP_UTC_OFFSET_MINUTES * MS_PER_MINUTE;

/** The instant, in epoch ms, when `iso` starts in the app's zone. */
export function dayStartMs(iso: IsoDate): number {
  const date = parseIsoDate(iso);
  if (!date) throw new RangeError(`Not a calendar date: ${iso}`);
  return Date.UTC(date.year, date.month - 1, date.day) - OFFSET_MS;
}

/** Minutes since midnight in the app's zone, 0 to 1439; the floor modulo keeps it positive before 1970. */
export function minuteOfDay(ms: number): number {
  const local = ms + OFFSET_MS;
  const dayMs = ((local % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY;
  return Math.floor(dayMs / MS_PER_MINUTE);
}

/** The UTC instants of the first midnight and of the midnight after the last day. */
export function dayRangeUtc(days: readonly IsoDate[]): { from: string; to: string } {
  return {
    from: new Date(dayStartMs(days[0])).toISOString(),
    to: new Date(dayStartMs(days[days.length - 1]) + MS_PER_DAY).toISOString(),
  };
}

/** The calendar day the instant falls on in the app's zone. */
export function localDayIso(ms: number): IsoDate {
  const local = new Date(ms + OFFSET_MS);
  return toIsoDate({
    year: local.getUTCFullYear(),
    month: local.getUTCMonth() + 1,
    day: local.getUTCDate(),
  });
}
