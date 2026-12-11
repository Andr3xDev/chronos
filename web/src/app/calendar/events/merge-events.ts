import { CalendarEvent } from './event.model';

/** A save not yet confirmed by a later load; `null` means the event was deleted. */
export interface OverlayEntry {
  readonly event: CalendarEvent | null;
  /** The request counter when the save settled. */
  readonly seq: number;
}

export type Overlay = ReadonlyMap<string, OverlayEntry>;

interface InstantRange {
  readonly from: string;
  readonly to: string;
}

export const byStartThenEnd = (a: CalendarEvent, b: CalendarEvent): number =>
  Date.parse(a.start) - Date.parse(b.start) || Date.parse(a.end) - Date.parse(b.end);

export function overlapsRange(event: CalendarEvent, range: InstantRange): boolean {
  return (
    Date.parse(event.start) < Date.parse(range.to) && Date.parse(event.end) > Date.parse(range.from)
  );
}

/**
 * The events to draw: the last loaded list with the unconfirmed saves laid over it, so a load that
 * started before a save cannot drop the saved event. Sorted by start then end.
 */
export function mergeEvents(
  loaded: readonly CalendarEvent[],
  overlay: Overlay,
  range: InstantRange,
): CalendarEvent[] {
  const saved = [...overlay.values()]
    .map((entry) => entry.event)
    .filter((event): event is CalendarEvent => event !== null && overlapsRange(event, range));
  // Loaded events are not range-filtered on purpose: the previous blocks stay while a new range
  // loads, and `toSegments` clips to the visible days.
  return [...loaded.filter((event) => !overlay.has(event.id)), ...saved].sort(byStartThenEnd);
}

/** Drops the entries that a load started after their save already reflects. */
export function pruneOverlay(overlay: Overlay, loadSeq: number): Overlay {
  return new Map([...overlay].filter(([, entry]) => entry.seq >= loadSeq));
}
