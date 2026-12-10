import { interpolate } from '../../i18n/interpolate';
import {
  IsoDate,
  Weekday,
  addDays,
  parseIsoDate,
  toIsoDate,
  weekdayOf,
} from '../../ui/date-picker/plain-date';
import { Meridiem, clockDigits, formatClock } from '../time/format-time';
import { localDayIso, minuteOfDay } from '../time/zone-time';

const MINUTES_PER_HOUR = 60;
const NOON_HOUR = 12;
const EN_DASH = '–';

/** The words the booked title is made of, already in the active language. */
export interface BookedText {
  readonly meridiem: Meridiem;
  readonly booked: string;
  readonly today: string;
  readonly tomorrow: string;
  readonly on: string;
  readonly weekdayName: (weekday: Weekday) => string;
  readonly monthName: (month: number) => string;
}

export interface BookedRange {
  readonly startMs: number;
  readonly endMs: number;
}

const isPm = (minute: number): boolean => Math.floor(minute / MINUTES_PER_HOUR) >= NOON_HOUR;

/** `1:30–2:30 PM`; both meridiems when they differ or the range ends on another day. */
export function formatBookedRange({ startMs, endMs }: BookedRange, meridiem: Meridiem): string {
  const start = minuteOfDay(startMs);
  const end = minuteOfDay(endMs);
  const spansBoth = isPm(start) !== isPm(end) || localDayIso(startMs) !== localDayIso(endMs);
  const startText = spansBoth ? formatClock(start, meridiem) : clockDigits(start);
  return `${startText}${EN_DASH}${formatClock(end, meridiem)}`;
}

/** `today`, `tomorrow` or `on Fri, Dec 11`, from the Bogota date of the start. */
export function bookedDayText(startMs: number, todayIso: IsoDate, text: BookedText): string {
  const day = localDayIso(startMs);
  if (day === todayIso) return text.today;
  const today = parseIsoDate(todayIso)!;
  if (day === toIsoDate(addDays(today, 1))) return text.tomorrow;
  const date = parseIsoDate(day)!;
  return interpolate(text.on, {
    weekday: text.weekdayName(weekdayOf(date)),
    month: text.monthName(date.month),
    day: date.day,
  });
}

export const bookedTitle = (range: BookedRange, todayIso: IsoDate, text: BookedText): string =>
  interpolate(text.booked, {
    range: formatBookedRange(range, text.meridiem),
    day: bookedDayText(range.startMs, todayIso, text),
  });
