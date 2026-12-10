import { describe, expect, it } from 'vitest';
import { CalendarEvent, EventLink } from '../events/event.model';
import { scheduledHoursByLink } from './scheduled-hours';

const link = (externalId: string): EventLink => ({ provider: 'LINEAR', kind: 'ISSUE', externalId });

const event = (start: string, end: string, ...links: EventLink[]): CalendarEvent => ({
  id: start,
  title: 'e',
  type: 'EVENT',
  start,
  end,
  source: 'CHRONOS',
  links,
});

describe('scheduledHoursByLink', () => {
  it('sums the durations of the events of one link', () => {
    const hours = scheduledHoursByLink([
      event('2026-12-10T14:00:00Z', '2026-12-10T15:00:00Z', link('a')),
      event('2026-12-10T16:00:00Z', '2026-12-10T17:30:00Z', link('a')),
    ]);
    expect(hours.get('ISSUE:a')).toEqual({ hours: 2.5, blocks: 2 });
  });

  it('gives each link of one event its full duration', () => {
    const hours = scheduledHoursByLink([
      event('2026-12-10T14:00:00Z', '2026-12-10T16:00:00Z', link('a'), link('b')),
    ]);
    expect(hours.get('ISSUE:a')?.hours).toBe(2);
    expect(hours.get('ISSUE:b')?.hours).toBe(2);
  });

  it('adds nothing for an event without links and is empty without events', () => {
    expect(scheduledHoursByLink([event('2026-12-10T14:00:00Z', '2026-12-10T15:00:00Z')]).size).toBe(
      0,
    );
    expect(scheduledHoursByLink([]).size).toBe(0);
  });
});
