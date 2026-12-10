import { linkKey } from '../../linear/link-key';
import { CalendarEvent } from '../events/event.model';

/** What the booked event looked like when it was created. */
export interface BookingSnapshot {
  readonly startMs: number;
  readonly endMs: number;
  readonly title: string;
  readonly linkKeys: readonly string[];
}

export interface Booking {
  readonly id: string;
  readonly snapshot: BookingSnapshot;
  /** Latched once the event was opened or seen changed: it may hold edits Undo must not destroy. */
  touched: boolean;
}

/** Whether the event still looks as it did when booked. */
export function matchesSnapshot(booking: Booking, current: CalendarEvent): boolean {
  const { startMs, endMs, title, linkKeys } = booking.snapshot;
  const keys = current.links.map(linkKey);
  return (
    Date.parse(current.start) === startMs &&
    Date.parse(current.end) === endMs &&
    current.title === title &&
    keys.length === linkKeys.length &&
    keys.every((key, index) => key === linkKeys[index])
  );
}

/**
 * Undo may delete only an event nobody has opened, edited, moved or linked since the booking.
 * An event out of the loaded range (`undefined`) is deleted unless it was seen touched earlier.
 */
export function canUndoBooking(booking: Booking, current: CalendarEvent | undefined): boolean {
  if (booking.touched) return false;
  return !current || matchesSnapshot(booking, current);
}
