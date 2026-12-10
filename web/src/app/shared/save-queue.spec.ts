import { CalendarEvent, EventLink } from '../calendar/events/event.model';
import { SaveSlot, markSent, nextToSend, onFailed, onSaved, queueChange } from './save-queue';

const LINK: EventLink = { provider: 'LINEAR', kind: 'ISSUE', externalId: 'IO-1' };
const base: CalendarEvent = {
  id: 'a',
  title: 'Plan',
  type: 'EVENT',
  start: '2026-12-09T15:00:00.000Z',
  end: '2026-12-09T16:00:00.000Z',
  source: 'CHRONOS',
  links: [],
};
const withTitle = (title: string): CalendarEvent => ({ ...base, title });
const sameEvent = (a: CalendarEvent, b: CalendarEvent): boolean =>
  a.title === b.title &&
  a.type === b.type &&
  a.start === b.start &&
  a.end === b.end &&
  a.links.length === b.links.length &&
  a.links.every(
    (link, i) => link.kind === b.links[i].kind && link.externalId === b.links[i].externalId,
  );

/** Sends whatever is next, as the saver does. */
function send(slot: SaveSlot<CalendarEvent>): SaveSlot<CalendarEvent> {
  const next = nextToSend(slot, sameEvent);
  return next === null ? slot : markSent(slot, next);
}

describe('save queue', () => {
  it('collapses a burst of three changes into one follow-up with the latest', () => {
    let slot = send(queueChange(undefined, base, withTitle('A')));
    expect(slot.inFlight?.title).toBe('A');

    slot = queueChange(slot, base, withTitle('B'));
    slot = queueChange(slot, base, withTitle('C'));
    expect(nextToSend(slot, sameEvent)).toBeNull();

    slot = onSaved(slot, withTitle('A'));
    expect(nextToSend(slot, sameEvent)?.title).toBe('C');
  });

  it('sends nothing when the change returns to the confirmed value', () => {
    const slot = queueChange(undefined, base, withTitle('A'));

    expect(nextToSend(queueChange(slot, base, base), sameEvent)).toBeNull();
  });

  it('is idle after a success with nothing pending', () => {
    const slot = onSaved(send(queueChange(undefined, base, withTitle('A'))), withTitle('A'));

    expect(slot.inFlight).toBeNull();
    expect(nextToSend(slot, sameEvent)).toBeNull();
  });

  it('reverts desired to confirmed on failure and drops later changes', () => {
    let slot = send(queueChange(undefined, base, withTitle('A')));
    slot = queueChange(slot, base, withTitle('B'));

    slot = onFailed(slot);

    expect(slot.desired).toBe(base);
    expect(slot.inFlight).toBeNull();
    expect(nextToSend(slot, sameEvent)).toBeNull();
  });

  it('leaves the slot it was given untouched, so a late result cannot alter a replaced slot', () => {
    const replaced = send(queueChange(undefined, base, withTitle('A')));
    const current = queueChange(replaced, base, withTitle('B'));

    onSaved(replaced, withTitle('A'));

    expect(current.confirmed).toBe(base);
    expect(current.desired.title).toBe('B');
    expect(replaced.inFlight?.title).toBe('A');
  });

  it('sends a links-only change and nothing when links return to confirmed', () => {
    const linked = { ...base, links: [LINK] };
    const slot = queueChange(undefined, base, linked);

    expect(nextToSend(slot, sameEvent)).toBe(linked);
    expect(nextToSend(queueChange(slot, base, { ...base, links: [] }), sameEvent)).toBeNull();
  });

  it('works on a type that is not an event', () => {
    interface Settings {
      readonly theme: { readonly name: string };
    }
    const deepSame = (a: Settings, b: Settings): boolean => a.theme.name === b.theme.name;
    const confirmed: Settings = { theme: { name: 'light' } };

    const slot = queueChange(undefined, confirmed, { theme: { name: 'dark' } });

    expect(nextToSend(slot, deepSame)?.theme.name).toBe('dark');
    expect(
      nextToSend(queueChange(slot, confirmed, { theme: { name: 'light' } }), deepSame),
    ).toBeNull();
  });
});
