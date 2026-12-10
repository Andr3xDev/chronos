import { dayIndexAt, minuteAt } from '../grid/grid-geometry';
import { MINUTES_PER_DAY, MS_PER_DAY, MS_PER_MINUTE } from '../time/zone-time';
import { MAX_EVENT_MS, MIN_EVENT_MS, SNAP_MINUTES } from './event-times';

export const DRAG_THRESHOLD_PX = 6;
const MINUTES_PER_HOUR = 60;

export type DragKind = 'CREATE' | 'MOVE' | 'RESIZE';

/** In the day-columns element's own coordinates. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface DragTimes {
  readonly startMs: number;
  readonly endMs: number;
}

export interface DragContext {
  readonly hourHeight: number;
  readonly fractions: readonly number[];
  readonly columnsWidth: number;
  readonly dayStartsMs: readonly number[];
  readonly rangeFromMs: number;
  readonly rangeToMs: number;
}

interface DragOrigin {
  readonly point: Point;
  /** The event being moved or resized; `null` while creating. */
  readonly original: DragTimes | null;
  /** Create only: the snapped start under the press. */
  readonly anchorStartMs: number;
  /** The day column under the press. */
  readonly pressDayIndex: number;
}

export type DragState =
  | { readonly phase: 'IDLE' }
  | { readonly phase: 'PRESSED'; readonly kind: DragKind; readonly origin: DragOrigin }
  | {
      readonly phase: 'DRAGGING';
      readonly kind: DragKind;
      readonly origin: DragOrigin;
      readonly preview: DragTimes;
      /** The last day column that had a valid hit-test, so a `null` never moves the preview. */
      readonly dayIndex: number;
    };

export type DragRelease =
  | { readonly type: 'NONE' }
  | { readonly type: 'CLICK' }
  | ({ readonly type: 'COMMIT' } & DragTimes);

const IDLE: DragState = { phase: 'IDLE' };
const clamp = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), high);

/** Snap applies to the delta, so an odd start such as 10:07 keeps its odd minutes. */
const snapMs = (dy: number, hourHeight: number): number =>
  Math.round(((dy / hourHeight) * MINUTES_PER_HOUR) / SNAP_MINUTES) * SNAP_MINUTES * MS_PER_MINUTE;

/** `original` is the event for MOVE and RESIZE and ignored for CREATE. A `null` hit-test starts nothing. */
export function press(
  kind: DragKind,
  point: Point,
  original: DragTimes | null,
  ctx: DragContext,
): DragState {
  const dayIndex = dayIndexAt(point.x, ctx.fractions, ctx.columnsWidth);
  if (kind !== 'RESIZE' && dayIndex === null) return IDLE;
  if (kind !== 'CREATE' && original === null) return IDLE;
  const pressDayIndex = dayIndex ?? 0;
  const lastStartMinute = MINUTES_PER_DAY - MIN_EVENT_MS / MS_PER_MINUTE;
  const anchorStartMs =
    kind === 'CREATE'
      ? ctx.dayStartsMs[pressDayIndex] +
        Math.min(minuteAt(point.y, ctx.hourHeight, SNAP_MINUTES), lastStartMinute) * MS_PER_MINUTE
      : 0;
  return { phase: 'PRESSED', kind, origin: { point, original, anchorStartMs, pressDayIndex } };
}

function previewOf(
  kind: DragKind,
  origin: DragOrigin,
  point: Point,
  dayIndex: number,
  ctx: DragContext,
): DragTimes {
  const dy = point.y - origin.point.y;
  if (kind === 'CREATE') {
    const startMs = origin.anchorStartMs;
    const minEnd = startMs + MIN_EVENT_MS;
    const endMs = Math.min(
      Math.max(minEnd, startMs + snapMs(dy, ctx.hourHeight)),
      startMs + MAX_EVENT_MS,
      ctx.rangeToMs,
    );
    return { startMs, endMs };
  }
  const original = origin.original!;
  if (kind === 'RESIZE') {
    const minEnd = original.startMs + MIN_EVENT_MS;
    // Never below the original end, so an event already past the range does not jump; the minimum wins over the range edge.
    const maxEnd = Math.max(
      original.endMs,
      Math.min(original.startMs + MAX_EVENT_MS, ctx.rangeToMs),
      minEnd,
    );
    return {
      startMs: original.startMs,
      endMs: clamp(original.endMs + snapMs(dy, ctx.hourHeight), minEnd, maxEnd),
    };
  }
  const duration = original.endMs - original.startMs;
  const delta = snapMs(dy, ctx.hourHeight) + (dayIndex - origin.pressDayIndex) * MS_PER_DAY;
  const low = Math.min(original.startMs, ctx.rangeFromMs);
  const high = Math.max(original.startMs, ctx.rangeToMs - duration);
  const startMs = clamp(original.startMs + delta, low, high);
  return { startMs, endMs: startMs + duration };
}

export function move(state: DragState, point: Point, ctx: DragContext): DragState {
  if (state.phase === 'IDLE') return state;
  const { origin, kind } = state;
  if (
    state.phase === 'PRESSED' &&
    Math.abs(point.x - origin.point.x) + Math.abs(point.y - origin.point.y) <= DRAG_THRESHOLD_PX
  ) {
    return state;
  }
  const hit = kind === 'MOVE' ? dayIndexAt(point.x, ctx.fractions, ctx.columnsWidth) : null;
  const previousDay = state.phase === 'DRAGGING' ? state.dayIndex : origin.pressDayIndex;
  const dayIndex = hit ?? previousDay;
  return {
    phase: 'DRAGGING',
    kind,
    origin,
    dayIndex,
    preview: previewOf(kind, origin, point, dayIndex, ctx),
  };
}

export function release(state: DragState): DragRelease {
  if (state.phase === 'IDLE') return { type: 'NONE' };
  if (state.phase === 'PRESSED') return { type: 'CLICK' };
  const { original } = state.origin;
  // The threshold already filtered clicks, and a create has no original to equal.
  const unchanged =
    original !== null &&
    original.startMs === state.preview.startMs &&
    original.endMs === state.preview.endMs;
  return unchanged ? { type: 'NONE' } : { type: 'COMMIT', ...state.preview };
}
