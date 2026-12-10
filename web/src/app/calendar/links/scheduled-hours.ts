import { linkKey } from '../../linear/link-key';
import { ScheduledHours } from '../../linear/panel/scheduled-hours-format';
import { CalendarEvent } from '../events/event.model';

const MS_PER_HOUR = 3_600_000;

/** Each link gets the event's full duration, so a multi-link event counts once per link. */
export function scheduledHoursByLink(
  events: readonly CalendarEvent[],
): Map<string, ScheduledHours> {
  const byLink = new Map<string, ScheduledHours>();
  for (const event of events) {
    const hours = (Date.parse(event.end) - Date.parse(event.start)) / MS_PER_HOUR;
    for (const link of event.links) {
      const key = linkKey(link);
      const total = byLink.get(key) ?? { hours: 0, blocks: 0 };
      byLink.set(key, { hours: total.hours + hours, blocks: total.blocks + 1 });
    }
  }
  return byLink;
}
