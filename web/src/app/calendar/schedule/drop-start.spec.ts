import { describe, expect, it } from 'vitest';
import { MS_PER_DAY, MS_PER_MINUTE } from '../time/zone-time';
import { DropGeometry, dropStartMs } from './drop-start';

const HOUR_HEIGHT = 60;
const DAY_ONE = 1_000 * MS_PER_DAY;
const geometry = (fractions: number[]): DropGeometry => ({
  fractions,
  columnsWidth: 400,
  hourHeight: HOUR_HEIGHT,
  dayStartsMs: fractions.map((_, index) => DAY_ONE + index * MS_PER_DAY),
});
const minutesAfterDayOne = (ms: number | null) => ((ms ?? NaN) - DAY_ONE) / MS_PER_MINUTE;

describe('dropStartMs', () => {
  it('snaps down to 15 minutes', () => {
    // 60 px per hour: y = 607 is 10:07.
    expect(minutesAfterDayOne(dropStartMs({ x: 10, y: 607 }, geometry([1, 1, 1, 1])))).toBe(600);
  });

  it('picks the day by column', () => {
    const ms = dropStartMs({ x: 250, y: 0 }, geometry([1, 1, 1, 1]));
    expect(minutesAfterDayOne(ms)).toBe(2 * 1440);
  });

  it('follows a widened column', () => {
    // Fractions 1 and 3 of 400 px: the second column starts at x = 100.
    const ms = dropStartMs({ x: 110, y: 0 }, geometry([1, 3]));
    expect(minutesAfterDayOne(ms)).toBe(1440);
  });

  it('snaps 23:50 to 23:45 without clamping to the day', () => {
    // y = 1430 is 23:50.
    expect(minutesAfterDayOne(dropStartMs({ x: 10, y: 1430 }, geometry([1])))).toBe(23 * 60 + 45);
  });

  it('is null outside the day columns', () => {
    expect(dropStartMs({ x: -1, y: 100 }, geometry([1, 1]))).toBeNull();
    expect(dropStartMs({ x: 400, y: 100 }, geometry([1, 1]))).toBeNull();
  });
});
