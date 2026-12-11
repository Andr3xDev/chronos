import { interpolate } from '../../i18n/interpolate';
import { IsoDate, parseIsoDate } from '../../ui/date-picker/plain-date';
import { HOURS_PER_DAY } from '../grid/grid-geometry';
import { localDayIso, minuteOfDay } from './zone-time';

/** Keeps AM/PM on the same line as the time. */
export const NO_BREAK_SPACE = ' ';
const MINUTES_PER_HOUR = 60;
const NOON_HOUR = 12;
const MINUTE_DIGITS = 2;
const EN_DASH = '–';

export interface Meridiem {
  readonly am: string;
  readonly pm: string;
}

export interface RangeText {
  readonly monthName: (month: number) => string;
  readonly sameMonth: string;
  readonly crossMonth: string;
  readonly crossYear: string;
}

function parts(hour: number, meridiem: Meridiem): { hour12: number; suffix: string } {
  const hourOfDay = hour % HOURS_PER_DAY;
  return {
    hour12: hourOfDay % NOON_HOUR || NOON_HOUR,
    suffix: hourOfDay < NOON_HOUR ? meridiem.am : meridiem.pm,
  };
}

/** `1:05`, the digits of a 12-hour clock time without the meridiem. */
export function clockDigits(minuteOfDay: number): string {
  const { hour12 } = parts(Math.floor(minuteOfDay / MINUTES_PER_HOUR), { am: '', pm: '' });
  const minutes = String(minuteOfDay % MINUTES_PER_HOUR).padStart(MINUTE_DIGITS, '0');
  return `${hour12}:${minutes}`;
}

/** `1:05 PM`; minute 1440 (the end of the day) reads as 12 AM. */
export function formatClock(minuteOfDay: number, meridiem: Meridiem): string {
  const { suffix } = parts(Math.floor(minuteOfDay / MINUTES_PER_HOUR), meridiem);
  return `${clockDigits(minuteOfDay)}${NO_BREAK_SPACE}${suffix}`;
}

export interface TimeRange {
  readonly startMs: number;
  readonly endMs: number;
}

const isPm = (minute: number): boolean => Math.floor(minute / MINUTES_PER_HOUR) >= NOON_HOUR;

/** `1:30–2:30 PM`; both meridiems when they differ or the range ends on another day. */
export function formatBookedRange({ startMs, endMs }: TimeRange, meridiem: Meridiem): string {
  const start = minuteOfDay(startMs);
  const end = minuteOfDay(endMs);
  const spansBoth = isPm(start) !== isPm(end) || localDayIso(startMs) !== localDayIso(endMs);
  const startText = spansBoth ? formatClock(start, meridiem) : clockDigits(start);
  return `${startText}${EN_DASH}${formatClock(end, meridiem)}`;
}

/** `12 AM`, `1 PM`: the label of an hour row. */
export function formatHour(hour: number, meridiem: Meridiem): string {
  const { hour12, suffix } = parts(hour, meridiem);
  return `${hour12}${NO_BREAK_SPACE}${suffix}`;
}

/** The visible days as `Dec 8 – 14, 2026`; both years show when the range crosses a year. */
export function formatRangeLabel(days: readonly IsoDate[], text: RangeText): string {
  const first = parseIsoDate(days[0])!;
  const last = parseIsoDate(days[days.length - 1])!;
  const template =
    first.year !== last.year
      ? text.crossYear
      : first.month === last.month
        ? text.sameMonth
        : text.crossMonth;
  return interpolate(template, {
    month: text.monthName(first.month),
    startMonth: text.monthName(first.month),
    endMonth: text.monthName(last.month),
    start: first.day,
    end: last.day,
    startYear: first.year,
    year: last.year,
  });
}
