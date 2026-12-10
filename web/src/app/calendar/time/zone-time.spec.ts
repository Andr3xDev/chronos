import { APP_TIME_ZONE } from '../../shared/app-time-zone';
import { dayRangeUtc, dayStartMs, localDayIso, minuteOfDay } from './zone-time';

describe('zone-time', () => {
  it('starts a day at 05:00 UTC', () => {
    expect(new Date(dayStartMs('2026-12-08')).toISOString()).toBe('2026-12-08T05:00:00.000Z');
  });

  it('ends the range at the midnight after the last day', () => {
    expect(dayRangeUtc(['2026-12-08', '2026-12-09', '2026-12-10'])).toEqual({
      from: '2026-12-08T05:00:00.000Z',
      to: '2026-12-11T05:00:00.000Z',
    });
  });

  it('puts 04:59Z on the previous day and 05:00Z on the next', () => {
    const before = Date.parse('2026-12-08T04:59:00Z');
    const after = Date.parse('2026-12-08T05:00:00Z');

    expect(localDayIso(before)).toBe('2026-12-07');
    expect(minuteOfDay(before)).toBe(1439);
    expect(localDayIso(after)).toBe('2026-12-08');
    expect(minuteOfDay(after)).toBe(0);
  });

  it('reads the minute of the day in the app zone', () => {
    expect(minuteOfDay(Date.parse('2026-12-09T15:00:00Z'))).toBe(10 * 60);
  });

  it('keeps the minute of day positive before 1970', () => {
    expect(minuteOfDay(Date.parse('1960-06-01T05:30:00Z'))).toBe(30);
  });

  it('matches Intl for the app zone', () => {
    const intl = new Intl.DateTimeFormat('en-US', {
      timeZone: APP_TIME_ZONE,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    const instants = ['2026-01-01T00:00:00Z', '2026-06-15T12:34:00Z', '2026-12-31T23:59:00Z'];

    for (const instant of instants) {
      const parts = Object.fromEntries(
        intl.formatToParts(Date.parse(instant)).map((part) => [part.type, part.value]),
      );
      const ms = Date.parse(instant);
      expect(localDayIso(ms)).toBe(`${parts['year']}-${parts['month']}-${parts['day']}`);
      expect(minuteOfDay(ms)).toBe(+parts['hour'] * 60 + +parts['minute']);
    }
  });
});
