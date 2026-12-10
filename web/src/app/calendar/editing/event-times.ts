import { IsoDate } from '../../ui/date-picker/plain-date';
import { MS_PER_DAY, MS_PER_MINUTE, dayStartMs, localDayIso, minuteOfDay } from '../time/zone-time';

/** Length of a new event; the toolbar and `link-and-schedule` both use it. */
export const DEFAULT_EVENT_MINUTES = 60;
/** Drag and keyboard step; the shortest event is one step. */
export const SNAP_MINUTES = 15;
export const MIN_EVENT_MS = SNAP_MINUTES * MS_PER_MINUTE;
export const MAX_EVENT_MS = MS_PER_DAY;

export interface EventTimes {
  readonly startMs: number;
  readonly endMs: number;
}

/** An event's instants, as the API sends them. */
export interface TimedEvent {
  readonly start: string;
  readonly end: string;
}

const toTimes = (event: TimedEvent): EventTimes => ({
  startMs: Date.parse(event.start),
  endMs: Date.parse(event.end),
});

export const isoTimes = ({ startMs, endMs }: EventTimes): TimedEvent => ({
  start: new Date(startMs).toISOString(),
  end: new Date(endMs).toISOString(),
});

/** An explicit End edit: End at or before Start means the next day, so equal is exactly 24 h. */
export function resolveEnd(startMs: number, endMinute: number): EventTimes {
  const endOnStartDay = dayStartMs(localDayIso(startMs)) + endMinute * MS_PER_MINUTE;
  return {
    startMs,
    endMs: endOnStartDay <= startMs ? endOnStartDay + MAX_EVENT_MS : endOnStartDay,
  };
}

/** A Start edit moves End by the same delta, so the duration stays and the next-day rule never applies. */
export function resolveStart(event: TimedEvent, startMinute: number): EventTimes {
  const { startMs, endMs } = toTimes(event);
  const newStartMs = dayStartMs(localDayIso(startMs)) + startMinute * MS_PER_MINUTE;
  return { startMs: newStartMs, endMs: newStartMs + Math.min(endMs - startMs, MAX_EVENT_MS) };
}

/** A Date edit keeps both wall times and the duration (a fixed-offset day is always 24 h). */
export function resolveDate(event: TimedEvent, date: IsoDate): EventTimes {
  const { startMs, endMs } = toTimes(event);
  const newStartMs = dayStartMs(date) + minuteOfDay(startMs) * MS_PER_MINUTE;
  return { startMs: newStartMs, endMs: newStartMs + (endMs - startMs) };
}

export const endsNextDay = (startMs: number, endMs: number): boolean =>
  localDayIso(endMs) !== localDayIso(startMs);

export const dateOf = (startMs: number): IsoDate => localDayIso(startMs);
export const startMinuteOf = (startMs: number): number => minuteOfDay(startMs);
export const endMinuteOf = (endMs: number): number => minuteOfDay(endMs);
