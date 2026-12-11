import { describe, expect, it } from 'vitest';
import { CalendarEvent } from '../events/event.model';
import { Booking, canUndoBooking } from './booking-touch';

const START = '2026-12-10T14:00:00.000Z';
const END = '2026-12-10T15:00:00.000Z';
const link = { provider: 'LINEAR', kind: 'ISSUE', externalId: 'a' } as const;

const booking = (touched = false): Booking => ({
  id: 'e1',
  snapshot: {
    startMs: Date.parse(START),
    endMs: Date.parse(END),
    title: 'Fix login',
    linkKeys: ['ISSUE:a'],
  },
  touched,
});

const event = (patch: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id: 'e1',
  title: 'Fix login',
  type: 'EVENT',
  start: START,
  end: END,
  source: 'CHRONOS',
  links: [link],
  ...patch,
});

describe('canUndoBooking', () => {
  it('is true for the event as booked', () => {
    expect(canUndoBooking(booking(), event())).toBe(true);
  });

  it('is false once the booking was touched', () => {
    expect(canUndoBooking(booking(true), event())).toBe(false);
  });

  it('is true when the event is absent and untouched, as after navigating to another range', () => {
    expect(canUndoBooking(booking(), undefined)).toBe(true);
  });

  it('is false when the event is absent but touched, as after a move out of range', () => {
    expect(canUndoBooking(booking(true), undefined)).toBe(false);
  });

  it.each([
    ['moved', { start: '2026-12-10T15:00:00.000Z', end: '2026-12-10T16:00:00.000Z' }],
    ['resized', { end: '2026-12-10T15:30:00.000Z' }],
    ['retitled', { title: 'Other' }],
    ['linked', { links: [link, { ...link, externalId: 'b' }] }],
    ['unlinked', { links: [] }],
  ])('is false when the event was %s', (_, patch) => {
    expect(canUndoBooking(booking(), event(patch))).toBe(false);
  });
});
