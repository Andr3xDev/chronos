import {
  baseHourHeight,
  columnFractions,
  columnTemplate,
  dayIndexAt,
  gridBodyHeightPx,
  initialScrollTop,
  minuteAt,
  minutesToPx,
  nextScrollAction,
} from './grid-geometry';

const HOUR_HEIGHT = 60;
const minuteOf = (hour: number, minute = 0) => hour * 60 + minute;

describe('grid-geometry', () => {
  it('derives the base row height from the viewport', () => {
    expect(baseHourHeight(720)).toBe(60);
    expect(baseHourHeight(200)).toBe(24);
  });

  it('converts minutes to pixels', () => {
    expect(minutesToPx(90, HOUR_HEIGHT)).toBe(90);
  });

  it('shares columns equally, or widens one day', () => {
    expect(columnFractions(7, null, 'WEEK')).toEqual([1, 1, 1, 1, 1, 1, 1]);
    expect(columnFractions(7, 2, 'WEEK')).toEqual([1, 1, 4, 1, 1, 1, 1]);
    expect(columnFractions(3, 1, 'THREE_DAYS')).toEqual([1, 2.5, 1]);
    expect(columnTemplate([1, 2.5])).toBe(
      'var(--calendar-time-column) minmax(0, 1fr) minmax(0, 2.5fr)',
    );
  });

  describe('dayIndexAt', () => {
    const fractions = columnFractions(3, 1, 'THREE_DAYS');
    const width = 450;

    it('finds the column, widened day included', () => {
      expect(dayIndexAt(0, fractions, width)).toBe(0);
      expect(dayIndexAt(99, fractions, width)).toBe(0);
      expect(dayIndexAt(100, fractions, width)).toBe(1);
      expect(dayIndexAt(349, fractions, width)).toBe(1);
      expect(dayIndexAt(350, fractions, width)).toBe(2);
    });

    it('returns null in the label column and at or past the right edge', () => {
      expect(dayIndexAt(-1, fractions, width)).toBeNull();
      expect(dayIndexAt(width, fractions, width)).toBeNull();
    });
  });

  it('snaps minutes and clamps them to the day', () => {
    expect(minuteAt(90, HOUR_HEIGHT, 15)).toBe(90);
    expect(minuteAt(100, HOUR_HEIGHT, 15)).toBe(90);
    expect(minuteAt(-20, HOUR_HEIGHT, 15)).toBe(0);
    expect(minuteAt(5000, HOUR_HEIGHT, 15)).toBe(1440);
  });

  it('fills the scroller at low zoom', () => {
    expect(gridBodyHeightPx(30, 720)).toBe(720);
    expect(gridBodyHeightPx(60, 720)).toBe(1440);
  });

  describe('initialScrollTop', () => {
    it('shows a little before now when there are no events', () => {
      const top = initialScrollTop({
        nowMinute: minuteOf(13, 20),
        firstEventMinute: null,
        hourHeight: HOUR_HEIGHT,
      });
      expect(top).toBe(minutesToPx(minuteOf(12, 5), HOUR_HEIGHT));
    });

    it('shows the first event when it is earlier', () => {
      const top = initialScrollTop({
        nowMinute: minuteOf(13, 20),
        firstEventMinute: minuteOf(8),
        hourHeight: HOUR_HEIGHT,
      });
      expect(top).toBe(minutesToPx(minuteOf(7, 45), HOUR_HEIGHT));
    });

    it('never scrolls above the top', () => {
      const top = initialScrollTop({
        nowMinute: minuteOf(0, 30),
        firstEventMinute: null,
        hourHeight: HOUR_HEIGHT,
      });
      expect(top).toBe(0);
    });
  });

  describe('nextScrollAction', () => {
    const base = {
      viewportHeight: 720,
      eventsSettled: true,
      initialScrollDone: false,
      lastHourHeight: null as number | null,
      hourHeight: 60,
    };

    it('waits for a measured viewport', () => {
      expect(nextScrollAction({ ...base, viewportHeight: 0 })).toBe('NONE');
    });

    it('only records the first measurement', () => {
      expect(nextScrollAction(base)).toBe('RECORD');
    });

    it('scrolls to the initial position once measured and settled', () => {
      expect(nextScrollAction({ ...base, lastHourHeight: 60 })).toBe('INITIAL_SCROLL');
    });

    it('does not scroll while events are not settled', () => {
      expect(nextScrollAction({ ...base, lastHourHeight: 60, eventsSettled: false })).toBe('NONE');
    });

    it('records a zoom that happens before the initial scroll', () => {
      expect(
        nextScrollAction({ ...base, lastHourHeight: 60, hourHeight: 75, eventsSettled: false }),
      ).toBe('RECORD');
    });

    it('keeps the center on a zoom after the initial scroll', () => {
      const scrolled = { ...base, initialScrollDone: true, lastHourHeight: 60 };
      expect(nextScrollAction({ ...scrolled, hourHeight: 75 })).toBe('KEEP_CENTER');
      expect(nextScrollAction(scrolled)).toBe('NONE');
    });
  });
});
