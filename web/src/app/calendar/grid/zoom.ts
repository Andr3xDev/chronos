import { HOURS_PER_DAY } from './grid-geometry';

export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 3;
export const ZOOM_BUTTON_STEP = 1.25;
export const WHEEL_IN = 1.1;
export const WHEEL_OUT = 0.9;
const ZOOM_DECIMALS = 100;

/** Clamped and rounded to 2 decimals, so in then out does not return to the same value. */
export const applyZoomFactor = (zoom: number, factor: number): number =>
  Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom * factor)) * ZOOM_DECIMALS) / ZOOM_DECIMALS;

/**
 * The factor for a wheel turn: in when scrolling up, out when down. Browsers disagree on which
 * axis Shift+wheel reports, so `deltaX` stands in when `deltaY` is 0.
 */
export function zoomByWheel(deltaX: number, deltaY: number): number {
  const delta = deltaY !== 0 ? deltaY : deltaX;
  if (delta === 0) return 1;
  return delta < 0 ? WHEEL_IN : WHEEL_OUT;
}

/** The scroll position that keeps the hour at the center of the viewport under the center. */
export function scrollTopAfterZoom(input: {
  scrollTop: number;
  viewportHeight: number;
  oldHourHeight: number;
  newHourHeight: number;
}): number {
  const { scrollTop, viewportHeight, oldHourHeight, newHourHeight } = input;
  const centerHour = (scrollTop + viewportHeight / 2) / oldHourHeight;
  const maxScroll = Math.max(0, HOURS_PER_DAY * newHourHeight - viewportHeight);
  return Math.min(maxScroll, Math.max(0, centerHour * newHourHeight - viewportHeight / 2));
}
