import { Point } from '../editing/drag-session';
import { SNAP_MINUTES } from '../editing/event-times';
import { dayIndexAt, minuteAt } from '../grid/grid-geometry';
import { MS_PER_MINUTE } from '../time/zone-time';

export interface DropGeometry {
  readonly fractions: readonly number[];
  readonly columnsWidth: number;
  readonly hourHeight: number;
  readonly dayStartsMs: readonly number[];
}

/**
 * The start of an event dropped at `point` (the day-columns element's own coordinates), snapped
 * down to 15 minutes; `null` outside the day columns. It is not clamped to the day: a drop at
 * 11:50 PM starts at 11:45 PM and ends after midnight.
 */
export function dropStartMs(point: Point, geometry: DropGeometry): number | null {
  const day = dayIndexAt(point.x, geometry.fractions, geometry.columnsWidth);
  if (day === null) return null;
  return (
    geometry.dayStartsMs[day] + minuteAt(point.y, geometry.hourHeight, SNAP_MINUTES) * MS_PER_MINUTE
  );
}
