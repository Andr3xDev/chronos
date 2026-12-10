const MINUTES_PER_HOUR = 60;
const NOON_HOUR = 12;
const HOURS_PER_DAY = 24;
/** Hour, optional minutes (with `:`, `.` or none), optional `a`/`p` with `m` and dots ("p. m."). */
const TIME_TEXT = /^(\d{1,2})(?:[:.]?(\d{2}))?\s*(?:([ap])\.?\s*m?\.?)?$/;

/** The minute of day (0 to 1439) the text means, or `null`. Without a meridiem the hour is 24-hour. */
export function parseTime(text: string): number | null {
  const match = TIME_TEXT.exec(text.trim().toLowerCase());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = match[2] === undefined ? 0 : Number(match[2]);
  if (minute >= MINUTES_PER_HOUR) return null;
  const meridiem = match[3];
  if (meridiem === undefined) {
    return hour < HOURS_PER_DAY ? hour * MINUTES_PER_HOUR + minute : null;
  }
  if (hour < 1 || hour > NOON_HOUR) return null;
  const hourOfDay = (hour % NOON_HOUR) + (meridiem === 'p' ? NOON_HOUR : 0);
  return hourOfDay * MINUTES_PER_HOUR + minute;
}
