import { TestBed } from '@angular/core/testing';
import { CalendarState } from './calendar-state';

/** 2026-12-09 10:00 in Bogota. */
const NOW = '2026-12-09T15:00:00Z';

describe('CalendarState', () => {
  let state: CalendarState;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
    state = TestBed.inject(CalendarState);
  });

  afterEach(() => vi.useRealTimers());

  it('opens on a week that starts the day before today', () => {
    expect(state.view()).toBe('WEEK');
    expect(state.days()[0]).toBe('2026-12-08');
    expect(state.days()[6]).toBe('2026-12-14');
    expect(state.range()).toEqual({
      from: '2026-12-08T05:00:00.000Z',
      to: '2026-12-15T05:00:00.000Z',
    });
  });

  it('shows three days from the same start date', () => {
    state.setView('THREE_DAYS');

    expect(state.days()).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
  });

  it('moves by the visible days and returns to the anchor on Today', () => {
    state.next();
    expect(state.startDate()).toBe('2026-12-15');

    state.goToToday();
    expect(state.startDate()).toBe('2026-12-08');

    state.setView('THREE_DAYS');
    state.previous();
    expect(state.startDate()).toBe('2026-12-05');
  });

  it('widens one day at a time and restores it with the same day', () => {
    state.toggleWiden('2026-12-09');
    state.toggleWiden('2026-12-10');
    expect(state.widenedDay()).toBe('2026-12-10');

    state.toggleWiden('2026-12-10');
    expect(state.widenedDay()).toBeNull();
  });

  it('resets the widened day on next, today and view change', () => {
    const widen = () => state.toggleWiden('2026-12-09');

    widen();
    state.next();
    expect(state.widenedDay()).toBeNull();

    widen();
    state.goToToday();
    expect(state.widenedDay()).toBeNull();

    widen();
    state.setView('THREE_DAYS');
    expect(state.widenedDay()).toBeNull();
  });

  it('reveal keeps the range when the day is visible', () => {
    state.toggleWiden('2026-12-09');

    state.reveal('2026-12-14');

    expect(state.startDate()).toBe('2026-12-08');
    expect(state.widenedDay()).toBe('2026-12-09');
  });

  it('reveal moves the range to a day outside it and clears the widened day', () => {
    state.toggleWiden('2026-12-09');

    state.reveal('2026-12-20');

    expect(state.startDate()).toBe('2026-12-19');
    expect(state.days()).toContain('2026-12-20');
    expect(state.widenedDay()).toBeNull();
  });

  it('clamps the zoom, flags the limits and resets', () => {
    for (let step = 0; step < 10; step++) state.zoomIn();
    expect(state.zoom()).toBe(3);
    expect(state.canZoomIn()).toBe(false);

    for (let step = 0; step < 20; step++) state.zoomOut();
    expect(state.zoom()).toBe(0.5);
    expect(state.canZoomOut()).toBe(false);

    state.resetZoom();
    expect(state.zoom()).toBe(1);
  });

  it('scales the row height with the zoom', () => {
    state.setViewportHeight(720);
    state.zoomIn();

    expect(state.hourHeight()).toBe(75);
  });
});
