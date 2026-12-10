import { dayStartMs } from '../time/zone-time';
import { endsNextDay, resolveDate, resolveEnd, resolveStart } from './event-times';

const HOUR_MS = 3_600_000;
const DAY = '2026-12-09';
const at = (hour: number, day = DAY): number => dayStartMs(day) + hour * HOUR_MS;
const event = (startMs: number, endMs: number) => ({
  start: new Date(startMs).toISOString(),
  end: new Date(endMs).toISOString(),
});
const hours = (times: { startMs: number; endMs: number }) =>
  (times.endMs - times.startMs) / HOUR_MS;

describe('resolveEnd', () => {
  it('moves End to the next day when it is earlier than Start', () => {
    expect(hours(resolveEnd(at(22), 60))).toBe(3);
  });

  it('makes End equal to Start exactly 24 hours', () => {
    expect(hours(resolveEnd(at(9), 9 * 60))).toBe(24);
  });

  it('reads 12:00 AM after a daytime Start as the next midnight', () => {
    expect(resolveEnd(at(14), 0).endMs).toBe(dayStartMs('2026-12-10'));
  });

  it('keeps End on the same day when it is later', () => {
    expect(hours(resolveEnd(at(9), 11 * 60 + 30))).toBe(2.5);
  });
});

describe('resolveStart', () => {
  it('shifts End with a later Start', () => {
    const times = resolveStart(event(at(9), at(10.5)), 11 * 60);
    expect(times).toEqual({ startMs: at(11), endMs: at(12.5) });
  });

  it('keeps the duration when Start passes End, on the same start day', () => {
    const times = resolveStart(event(at(9), at(10)), 22 * 60 + 30);
    expect(times).toEqual({ startMs: at(22.5), endMs: at(23.5) });
  });

  it('crosses midnight when the shifted End does', () => {
    const times = resolveStart(event(at(21), at(23)), 23 * 60);
    expect(times).toEqual({ startMs: at(23), endMs: at(25) });
  });

  it('keeps a 24 hour event at 24 hours', () => {
    expect(hours(resolveStart(event(at(9), at(33)), 13 * 60))).toBe(24);
  });
});

describe('resolveDate', () => {
  it('keeps wall times and duration on the new day', () => {
    const times = resolveDate(event(at(22), at(25)), '2026-12-15');
    expect(times).toEqual({ startMs: at(22, '2026-12-15'), endMs: at(25, '2026-12-15') });
  });
});

describe('endsNextDay', () => {
  it('is false within a day', () => {
    expect(endsNextDay(at(9), at(10))).toBe(false);
  });

  it('is true past midnight and for exactly 24 hours', () => {
    expect(endsNextDay(at(22), at(25))).toBe(true);
    expect(endsNextDay(at(9), at(33))).toBe(true);
  });

  it('is true for an end at the next midnight', () => {
    expect(endsNextDay(at(14), at(24))).toBe(true);
  });
});
