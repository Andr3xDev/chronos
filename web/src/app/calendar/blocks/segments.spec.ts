import { describe, expect, it } from 'vitest';
import { CalendarEvent } from '../events/event.model';
import { toSegments } from './segments';

const DAYS = ['2026-12-08', '2026-12-09', '2026-12-10'];

/** Bogota is UTC-5, so `22:00` local is `03:00Z` the next day; the helper takes local times. */
const event = (start: string, end: string): CalendarEvent => ({
  id: 'e',
  title: 'e',
  type: 'EVENT',
  start: `${start}-05:00`,
  end: `${end}-05:00`,
  source: 'CHRONOS',
  links: [],
});

describe('toSegments', () => {
  it('places a single-day event at its minutes', () => {
    const [segment, ...rest] = toSegments(
      [event('2026-12-08T14:00:00', '2026-12-08T15:30:00')],
      DAYS,
    );
    expect(rest).toEqual([]);
    expect(segment).toMatchObject({
      day: '2026-12-08',
      startMinute: 840,
      endMinute: 930,
      continuesBefore: false,
      continuesAfter: false,
    });
  });

  it('splits an event that crosses midnight', () => {
    const segments = toSegments([event('2026-12-08T22:00:00', '2026-12-09T02:00:00')], DAYS);
    expect(
      segments.map(({ day, startMinute, endMinute, continuesBefore, continuesAfter }) => ({
        day,
        startMinute,
        endMinute,
        continuesBefore,
        continuesAfter,
      })),
    ).toEqual([
      {
        day: '2026-12-08',
        startMinute: 1320,
        endMinute: 1440,
        continuesBefore: false,
        continuesAfter: true,
      },
      {
        day: '2026-12-09',
        startMinute: 0,
        endMinute: 120,
        continuesBefore: true,
        continuesAfter: false,
      },
    ]);
  });

  it('clips at the range edge and emits only visible days', () => {
    const segments = toSegments([event('2026-12-07T22:00:00', '2026-12-08T01:00:00')], DAYS);
    expect(segments).toHaveLength(1);
    expect(segments[0]).toMatchObject({
      day: '2026-12-08',
      startMinute: 0,
      endMinute: 60,
      continuesBefore: true,
    });
  });

  it('draws an event of exactly 24 hours as one full segment', () => {
    const segments = toSegments([event('2026-12-09T00:00:00', '2026-12-10T00:00:00')], DAYS);
    expect(segments).toHaveLength(1);
    expect(segments[0]).toMatchObject({
      day: '2026-12-09',
      startMinute: 0,
      endMinute: 1440,
      continuesBefore: false,
      continuesAfter: false,
    });
  });
});
