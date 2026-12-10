/**
 * A calendar date with no time and no time zone, held as an ISO string (`2026-12-08`).
 *
 * A string, not a `Date`: a `Date` is an instant, so the same value shifts a day when it
 * crosses a time zone or a DST change. The string is what the API's `LocalDate` and
 * `<input type="date">` use, it compares and sorts as text (`min <= value <= max`), and it
 * serializes as it is. Date arithmetic goes through UTC, which has no DST, and nothing here reads
 * the local zone: `todayIso` asks what day it is in the app's zone.
 */
export type IsoDate = string;

export interface PlainDate {
  readonly year: number;
  /** 1 to 12. */
  readonly month: number;
  readonly day: number;
}

/** 0 is Sunday, as in `Date#getDay`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const DAYS_IN_WEEK = 7;
const MONTHS_IN_YEAR = 12;
/** The year picker shows this many years at a time, as nuytek does. */
export const YEARS_PER_PAGE = 12;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATE_LENGTH = 'YYYY-MM-DD'.length;
/** Where the week starts on Sunday, for engines whose `Intl.Locale` has no week data. */
const SUNDAY_FIRST_REGIONS = new Set(['US', 'CA', 'MX', 'BR', 'JP', 'PH', 'IL', 'CO', 'PE', 'ZA']);
/** V1 fixes the zone for every user; it is not a setting. */
const APP_TIME_ZONE = 'America/Bogota';
const APP_ZONE_DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** A `Date` at midnight UTC, so formatting it with `timeZone: 'UTC'` never shifts the day. */
export const toUtcDate = ({ year, month, day }: PlainDate): Date =>
  new Date(Date.UTC(year, month - 1, day));
const fromUtcDate = (date: Date): PlainDate => ({
  year: date.getUTCFullYear(),
  month: date.getUTCMonth() + 1,
  day: date.getUTCDate(),
});

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** `null` for anything that is not a real calendar date, such as `2026-02-30`. */
export function parseIsoDate(iso: IsoDate | null | undefined): PlainDate | null {
  const match = ISO_DATE.exec(iso ?? '');
  if (!match) return null;
  const date = { year: +match[1], month: +match[2], day: +match[3] };
  const isReal =
    date.month >= 1 &&
    date.month <= MONTHS_IN_YEAR &&
    date.day >= 1 &&
    date.day <= daysInMonth(date.year, date.month);
  return isReal ? date : null;
}

export function toIsoDate(date: PlainDate): IsoDate {
  return toUtcDate(date).toISOString().slice(0, ISO_DATE_LENGTH);
}

/** The calendar date it is now in the app's zone, whatever zone the browser is set to. */
export function todayIso(now = new Date()): IsoDate {
  const parts = APP_ZONE_DATE_FORMAT.formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/**
 * The day the week starts on in `locale`: Monday in Spanish, Sunday in US English. Uses the week
 * data of `Intl.Locale`; where the engine has none (older Firefox), a region list stands in.
 * shortcut: the list covers the main Sunday-first regions only, extend it if a market needs more.
 */
export function firstWeekdayOf(locale: string): Weekday {
  const intlLocale = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };
  const firstDay = (intlLocale.getWeekInfo?.() ?? intlLocale.weekInfo)?.firstDay;
  if (firstDay !== undefined) return (firstDay % DAYS_IN_WEEK) as Weekday;
  const region = intlLocale.region ?? intlLocale.maximize().region;
  return region && SUNDAY_FIRST_REGIONS.has(region) ? 0 : 1;
}

/** The first year of the page of twelve that holds `year`: 2026 is in 2016 to 2027. */
export function yearPageStart(year: number): number {
  return year - (year % YEARS_PER_PAGE);
}

export function weekdayOf(date: PlainDate): Weekday {
  return toUtcDate(date).getUTCDay() as Weekday;
}

export function addDays(date: PlainDate, days: number): PlainDate {
  const moved = toUtcDate(date);
  moved.setUTCDate(moved.getUTCDate() + days);
  return fromUtcDate(moved);
}

/** Keeps the day of the month, or the last day of a shorter month: 31 Jan plus one month is 28 Feb. */
export function addMonths(date: PlainDate, months: number): PlainDate {
  const index = date.year * MONTHS_IN_YEAR + (date.month - 1) + months;
  const year = Math.floor(index / MONTHS_IN_YEAR);
  const month = (index % MONTHS_IN_YEAR) + 1;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}

/** The weeks of a month, each of seven cells, with `null` before the 1st and after the last day. */
export function monthWeeks(year: number, month: number, firstDay: Weekday): (PlainDate | null)[][] {
  const leading = (weekdayOf({ year, month, day: 1 }) - firstDay + DAYS_IN_WEEK) % DAYS_IN_WEEK;
  const cells: (PlainDate | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= daysInMonth(year, month); day++) cells.push({ year, month, day });
  while (cells.length % DAYS_IN_WEEK) cells.push(null);
  return Array.from({ length: cells.length / DAYS_IN_WEEK }, (_, week) =>
    cells.slice(week * DAYS_IN_WEEK, (week + 1) * DAYS_IN_WEEK),
  );
}

/** Whether `iso` lies inside the optional `min` and `max`, both included. */
export function isWithin(iso: IsoDate, min?: IsoDate | null, max?: IsoDate | null): boolean {
  return (!min || iso >= min) && (!max || iso <= max);
}

/** Where a key moves the focused day, or `null` for a key the grid does not use. */
export function moveFocusedDay(
  date: PlainDate,
  key: string,
  shift: boolean,
  firstDay: Weekday,
): PlainDate | null {
  const dayInWeek = (weekdayOf(date) - firstDay + DAYS_IN_WEEK) % DAYS_IN_WEEK;
  switch (key) {
    case 'ArrowLeft':
      return addDays(date, -1);
    case 'ArrowRight':
      return addDays(date, 1);
    case 'ArrowUp':
      return addDays(date, -DAYS_IN_WEEK);
    case 'ArrowDown':
      return addDays(date, DAYS_IN_WEEK);
    case 'Home':
      return addDays(date, -dayInWeek);
    case 'End':
      return addDays(date, DAYS_IN_WEEK - 1 - dayInWeek);
    case 'PageUp':
      return addMonths(date, shift ? -MONTHS_IN_YEAR : -1);
    case 'PageDown':
      return addMonths(date, shift ? MONTHS_IN_YEAR : 1);
    default:
      return null;
  }
}
