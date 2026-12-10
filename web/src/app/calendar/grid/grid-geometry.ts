import { CalendarView } from '../calendar-view';
import { MINUTES_PER_DAY } from '../time/zone-time';

export const HOURS_PER_DAY = 24;
/** Working hours: the grid shades the hours outside them and draws a stronger line at each edge. */
export const WORK_START_HOUR = 9;
export const WORK_END_HOUR = 18;
const MINUTES_PER_HOUR = 60;
/** How many hour rows fit the viewport at 100% zoom. */
const VISIBLE_HOURS_AT_FULL_ZOOM = 12;
const MIN_BASE_HOUR_HEIGHT_PX = 24;
/** Width of the widened day, in `fr`, against 1 for every other day. */
const WIDENED_FRACTION: Record<CalendarView, number> = { WEEK: 4, THREE_DAYS: 2.5 };
/** The minutes before the first event (or before now) that the initial scroll keeps in view. */
const SCROLL_LEAD_BEFORE_NOW_MINUTES = 60;
const SCROLL_LEAD_BEFORE_TOP_MINUTES = 15;

export type ScrollAction = 'NONE' | 'RECORD' | 'INITIAL_SCROLL' | 'KEEP_CENTER';

/** Row height at 100% zoom: twelve hours fill the viewport, never less than 24 px. */
export const baseHourHeight = (viewportHeight: number): number =>
  Math.max(MIN_BASE_HOUR_HEIGHT_PX, Math.floor(viewportHeight / VISIBLE_HOURS_AT_FULL_ZOOM));

export const minutesToPx = (minutes: number, hourHeight: number): number =>
  (minutes / MINUTES_PER_HOUR) * hourHeight;

export function columnFractions(
  count: number,
  widenedIndex: number | null,
  view: CalendarView,
): number[] {
  return Array.from({ length: count }, (_, index) =>
    index === widenedIndex ? WIDENED_FRACTION[view] : 1,
  );
}

export const columnTemplate = (fractions: readonly number[]): string =>
  `var(--calendar-time-column) ${fractions.map((fraction) => `minmax(0, ${fraction}fr)`).join(' ')}`;

/** The scroll position that shows the first event, or a little before now when none is earlier. */
export function initialScrollTop(input: {
  nowMinute: number;
  firstEventMinute: number | null;
  hourHeight: number;
}): number {
  const anchor = Math.min(
    input.nowMinute - SCROLL_LEAD_BEFORE_NOW_MINUTES,
    input.firstEventMinute ?? Infinity,
  );
  return minutesToPx(Math.max(0, anchor - SCROLL_LEAD_BEFORE_TOP_MINUTES), input.hourHeight);
}

/** At low zoom the 24 rows can be shorter than the scroller; the body still fills it. */
export const gridBodyHeightPx = (hourHeight: number, viewportHeight: number): number =>
  Math.max(HOURS_PER_DAY * hourHeight, viewportHeight);

/**
 * Which day column holds `x`, measured from the left edge of the day-columns element (the label
 * column excluded). `null` outside it: callers must ignore the pointer then.
 */
export function dayIndexAt(
  x: number,
  fractions: readonly number[],
  columnsWidth: number,
): number | null {
  if (x < 0 || x >= columnsWidth) return null;
  const total = fractions.reduce((sum, fraction) => sum + fraction, 0);
  let edge = 0;
  for (let index = 0; index < fractions.length; index++) {
    edge += (fractions[index] / total) * columnsWidth;
    if (x < edge) return index;
  }
  return fractions.length - 1;
}

/** The snapped minute under `y`, measured from the top of the 00:00 row. */
export function minuteAt(y: number, hourHeight: number, snapMinutes: number): number {
  const minute = Math.floor(((y / hourHeight) * MINUTES_PER_HOUR) / snapMinutes) * snapMinutes;
  return Math.min(MINUTES_PER_DAY, Math.max(0, minute));
}

/**
 * What the grid does after a render. The first real measurement only records the row height, so
 * the initial scroll and the center-keeping of a zoom never run with the placeholder height.
 */
export function nextScrollAction(input: {
  viewportHeight: number;
  eventsSettled: boolean;
  initialScrollDone: boolean;
  lastHourHeight: number | null;
  hourHeight: number;
}): ScrollAction {
  if (input.viewportHeight <= 0) return 'NONE';
  if (input.lastHourHeight === null) return 'RECORD';
  const changed = input.hourHeight !== input.lastHourHeight;
  if (input.initialScrollDone) return changed ? 'KEEP_CENTER' : 'NONE';
  if (input.eventsSettled) return 'INITIAL_SCROLL';
  return changed ? 'RECORD' : 'NONE';
}
