import { IsoDate } from '../../ui/date-picker/plain-date';
import { DisplayedEvent } from '../editing/draft-content';
import { MINUTES_PER_DAY, dayStartMs } from '../time/zone-time';

const MS_PER_MINUTE = 60_000;

/** The part of an event that falls on one visible day, in minutes from that day's midnight. */
export interface Segment {
  readonly event: DisplayedEvent;
  readonly day: IsoDate;
  readonly startMinute: number;
  readonly endMinute: number;
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
}

/** One segment per event and visible day it touches, clipped to 0 to 1440. */
export function toSegments(events: readonly DisplayedEvent[], days: readonly IsoDate[]): Segment[] {
  return events.flatMap((event) => {
    const start = Date.parse(event.start);
    const end = Date.parse(event.end);
    return days.flatMap((day) => {
      const dayStart = dayStartMs(day);
      const dayEnd = dayStart + MINUTES_PER_DAY * MS_PER_MINUTE;
      if (start >= dayEnd || end <= dayStart) return [];
      return [
        {
          event,
          day,
          startMinute: (Math.max(start, dayStart) - dayStart) / MS_PER_MINUTE,
          endMinute: (Math.min(end, dayEnd) - dayStart) / MS_PER_MINUTE,
          continuesBefore: start < dayStart,
          continuesAfter: end > dayEnd,
        },
      ];
    });
  });
}
