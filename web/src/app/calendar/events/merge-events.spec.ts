import { describe, expect, it } from 'vitest';
import { CalendarEvent } from './event.model';
import { Overlay, mergeEvents, overlapsRange, pruneOverlay } from './merge-events';

const RANGE = { from: '2026-12-08T05:00:00.000Z', to: '2026-12-15T05:00:00.000Z' };

const event = (id: string, start: string, end: string): CalendarEvent => ({
  id,
  title: id,
  type: 'EVENT',
  start,
  end,
  source: 'CHRONOS',
  links: [],
});

const MORNING = event('morning', '2026-12-08T14:00:00Z', '2026-12-08T15:00:00Z');
const NOON = event('noon', '2026-12-08T17:00:00Z', '2026-12-08T18:00:00Z');
const NO_OVERLAY: Overlay = new Map();
const ids = (events: CalendarEvent[]) => events.map((item) => item.id);

describe('mergeEvents', () => {
  it('shows the loaded list when nothing is unconfirmed', () => {
    expect(ids(mergeEvents([NOON, MORNING], NO_OVERLAY, RANGE))).toEqual(['morning', 'noon']);
  });

  it('shows a saved event that a stale load does not contain', () => {
    const overlay: Overlay = new Map([['noon', { event: NOON, seq: 1 }]]);
    expect(ids(mergeEvents([MORNING], overlay, RANGE))).toEqual(['morning', 'noon']);
  });

  it('lets the saved version win over the loaded one', () => {
    const renamed = { ...NOON, title: 'renamed' };
    const overlay: Overlay = new Map([['noon', { event: renamed, seq: 1 }]]);
    expect(mergeEvents([NOON], overlay, RANGE)).toEqual([renamed]);
  });

  it('hides a deleted id', () => {
    const overlay: Overlay = new Map([['noon', { event: null, seq: 1 }]]);
    expect(ids(mergeEvents([MORNING, NOON], overlay, RANGE))).toEqual(['morning']);
  });

  it('drops a saved event outside the range and keeps one touching it from inside', () => {
    const outside = event('outside', '2026-12-15T05:00:00Z', '2026-12-15T06:00:00Z');
    const inside = event('inside', '2026-12-08T04:00:00Z', '2026-12-08T05:30:00Z');
    const overlay: Overlay = new Map([
      ['outside', { event: outside, seq: 1 }],
      ['inside', { event: inside, seq: 1 }],
    ]);
    expect(ids(mergeEvents([], overlay, RANGE))).toEqual(['inside']);
  });

  it('orders by start, then by end', () => {
    const longer = event('longer', MORNING.start, '2026-12-08T16:00:00Z');
    expect(ids(mergeEvents([longer, NOON, MORNING], NO_OVERLAY, RANGE))).toEqual([
      'morning',
      'longer',
      'noon',
    ]);
  });
});

describe('overlapsRange', () => {
  it.each([
    ['ends exactly at the range start', '2026-12-08T04:00:00Z', '2026-12-08T05:00:00Z', false],
    ['starts exactly at the range end', '2026-12-15T05:00:00Z', '2026-12-15T06:00:00Z', false],
    [
      'straddles the range start across midnight',
      '2026-12-08T04:00:00Z',
      '2026-12-08T06:00:00Z',
      true,
    ],
  ])('an event that %s', (_name, start, end, expected) => {
    expect(overlapsRange(event('e', start, end), RANGE)).toBe(expected);
  });
});

describe('pruneOverlay', () => {
  const overlay: Overlay = new Map([
    ['before', { event: MORNING, seq: 1 }],
    ['during', { event: NOON, seq: 2 }],
  ]);

  it('drops only the entries saved before the load started', () => {
    expect([...pruneOverlay(overlay, 2).keys()]).toEqual(['during']);
  });

  it('keeps everything for a load that started earlier than the saves', () => {
    expect([...pruneOverlay(overlay, 1).keys()]).toEqual(['before', 'during']);
  });
});
