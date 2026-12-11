import { interpolate } from '../../i18n/interpolate';
import {
  IsoDate,
  Weekday,
  addDays,
  parseIsoDate,
  toIsoDate,
  weekdayOf,
} from '../../ui/date-picker/plain-date';
import { Meridiem, TimeRange, formatBookedRange } from '../time/format-time';
import { localDayIso } from '../time/zone-time';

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

export const bookedTitle = (range: TimeRange, todayIso: IsoDate, text: BookedText): string =>
  interpolate(text.booked, {
    range: formatBookedRange(range, text.meridiem),
    day: bookedDayText(range.startMs, todayIso, text),
  });
