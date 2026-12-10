import {
  addMonths,
  firstWeekdayOf,
  isWithin,
  monthWeeks,
  moveFocusedDay,
  parseIsoDate,
  todayIso,
  toIsoDate,
  yearPageStart,
} from './plain-date';

describe('plain-date', () => {
  it('pages years by twelve, as nuytek does', () => {
    expect(yearPageStart(2026)).toBe(2016);
    expect(yearPageStart(2016)).toBe(2016);
    expect(yearPageStart(2027)).toBe(2016);
    expect(yearPageStart(2028)).toBe(2028);
  });

  it('starts the week where the locale does: Monday in Spanish, Sunday in US English', () => {
    expect(firstWeekdayOf('es')).toBe(1);
    expect(firstWeekdayOf('es-ES')).toBe(1);
    expect(firstWeekdayOf('en-US')).toBe(0);
    expect(firstWeekdayOf('en-GB')).toBe(1);
  });

  it('rejects text that is not a real calendar date', () => {
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(parseIsoDate('8/12/2026')).toBeNull();
    expect(parseIsoDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
  });

  describe('todayIso', () => {
    it('is still the previous day one second before Bogota midnight', () => {
      expect(todayIso(new Date('2026-12-31T04:59:59Z'))).toBe('2026-12-30');
    });

    it('turns to the next day at Bogota midnight, whatever the browser zone is', () => {
      expect(todayIso(new Date('2026-12-31T05:00:00Z'))).toBe('2026-12-31');
    });
  });

  describe('monthWeeks', () => {
    const labelled = (year: number, month: number, firstDay: 0 | 1) =>
      monthWeeks(year, month, firstDay).map((week) => week.map((cell) => cell?.day ?? null));

    it('starts on Monday: 1 December 2026 is a Tuesday', () => {
      expect(labelled(2026, 12, 1)[0]).toEqual([null, 1, 2, 3, 4, 5, 6]);
    });

    it('starts on Sunday: the same month leads with two blanks', () => {
      expect(labelled(2026, 12, 0)[0]).toEqual([null, null, 1, 2, 3, 4, 5]);
    });

    it('fills the last week and handles a leap February', () => {
      const weeks = labelled(2024, 2, 1);
      expect(weeks.every((week) => week.length === 7)).toBe(true);
      expect(weeks.flat().filter(Boolean)).toHaveLength(29);
    });

    it('needs no leading blanks when the month starts on the first weekday', () => {
      expect(labelled(2026, 6, 1)[0][0]).toBe(1);
    });
  });

  describe('addMonths', () => {
    it('keeps the last day of a shorter month', () => {
      expect(addMonths({ year: 2026, month: 1, day: 31 }, 1)).toEqual({
        year: 2026,
        month: 2,
        day: 28,
      });
    });

    it('crosses the year in both directions', () => {
      expect(addMonths({ year: 2026, month: 12, day: 15 }, 1)).toMatchObject({
        year: 2027,
        month: 1,
      });
      expect(addMonths({ year: 2026, month: 1, day: 15 }, -1)).toMatchObject({
        year: 2025,
        month: 12,
      });
    });
  });

  describe('moveFocusedDay', () => {
    const tuesday = { year: 2026, month: 12, day: 1 };

    it('moves a day and a week across the month edge', () => {
      expect(toIsoDate(moveFocusedDay(tuesday, 'ArrowLeft', false, 1)!)).toBe('2026-11-30');
      expect(toIsoDate(moveFocusedDay(tuesday, 'ArrowDown', false, 1)!)).toBe('2026-12-08');
    });

    it('goes to the ends of the week the calendar shows', () => {
      expect(toIsoDate(moveFocusedDay(tuesday, 'Home', false, 1)!)).toBe('2026-11-30');
      expect(toIsoDate(moveFocusedDay(tuesday, 'End', false, 1)!)).toBe('2026-12-06');
      expect(toIsoDate(moveFocusedDay(tuesday, 'Home', false, 0)!)).toBe('2026-11-29');
    });

    it('moves a month, or a year with Shift, and ignores other keys', () => {
      expect(toIsoDate(moveFocusedDay(tuesday, 'PageDown', false, 1)!)).toBe('2027-01-01');
      expect(toIsoDate(moveFocusedDay(tuesday, 'PageUp', true, 1)!)).toBe('2025-12-01');
      expect(moveFocusedDay(tuesday, 'a', false, 1)).toBeNull();
    });
  });

  it('includes both ends of min and max and allows an open range', () => {
    expect(isWithin('2026-12-05', '2026-12-05', '2026-12-24')).toBe(true);
    expect(isWithin('2026-12-24', '2026-12-05', '2026-12-24')).toBe(true);
    expect(isWithin('2026-12-04', '2026-12-05', '2026-12-24')).toBe(false);
    expect(isWithin('2030-01-01')).toBe(true);
  });
});
