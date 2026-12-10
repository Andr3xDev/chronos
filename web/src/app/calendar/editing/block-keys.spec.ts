import { applyBlockCommand, mapBlockKey } from './block-keys';

const HOUR_MS = 3_600_000;
const MIN_MS = 60_000;
const START = Date.parse('2026-12-09T15:00:00Z');
const event = (hours: number) => ({
  start: new Date(START).toISOString(),
  end: new Date(START + hours * HOUR_MS).toISOString(),
});
const key = (
  name: string,
  modifiers: Partial<Record<'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey', boolean>> = {},
) =>
  mapBlockKey({
    key: name,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...modifiers,
  });

describe('mapBlockKey', () => {
  it('maps plain keys', () => {
    expect(key('Enter')).toEqual({ type: 'OPEN' });
    expect(key('Delete')).toEqual({ type: 'DELETE' });
    expect(key('Backspace')).toEqual({ type: 'DELETE' });
    expect(key('ArrowUp')).toEqual({ type: 'MOVE_MINUTES', minutes: -15 });
    expect(key('ArrowDown')).toEqual({ type: 'MOVE_MINUTES', minutes: 15 });
    expect(key('ArrowLeft')).toEqual({ type: 'MOVE_DAYS', days: -1 });
    expect(key('ArrowRight')).toEqual({ type: 'MOVE_DAYS', days: 1 });
  });

  it('resizes with Shift and Up or Down', () => {
    expect(key('ArrowUp', { shiftKey: true })).toEqual({ type: 'RESIZE_MINUTES', minutes: -15 });
    expect(key('ArrowDown', { shiftKey: true })).toEqual({ type: 'RESIZE_MINUTES', minutes: 15 });
  });

  it('ignores Shift with Left or Right, other modifiers and other keys', () => {
    expect(key('ArrowLeft', { shiftKey: true })).toBeNull();
    expect(key('ArrowRight', { shiftKey: true })).toBeNull();
    expect(key('ArrowUp', { ctrlKey: true })).toBeNull();
    expect(key('ArrowDown', { metaKey: true })).toBeNull();
    expect(key('Enter', { altKey: true })).toBeNull();
    expect(key('a')).toBeNull();
  });
});

describe('applyBlockCommand', () => {
  it('moves both ends by minutes and by days', () => {
    expect(applyBlockCommand(event(1), { type: 'MOVE_MINUTES', minutes: 15 })).toEqual({
      startMs: START + 15 * MIN_MS,
      endMs: START + HOUR_MS + 15 * MIN_MS,
    });
    expect(applyBlockCommand(event(1), { type: 'MOVE_DAYS', days: -1 })).toEqual({
      startMs: START - 24 * HOUR_MS,
      endMs: START - 23 * HOUR_MS,
    });
  });

  it('resizes End only', () => {
    expect(applyBlockCommand(event(1), { type: 'RESIZE_MINUTES', minutes: 15 })).toEqual({
      startMs: START,
      endMs: START + HOUR_MS + 15 * MIN_MS,
    });
  });

  it('returns null at the 15 minute floor and the 24 hour cap', () => {
    expect(applyBlockCommand(event(0.25), { type: 'RESIZE_MINUTES', minutes: -15 })).toBeNull();
    expect(applyBlockCommand(event(24), { type: 'RESIZE_MINUTES', minutes: 15 })).toBeNull();
  });

  it('stops at the floor and the cap instead of overshooting', () => {
    expect(applyBlockCommand(event(0.3), { type: 'RESIZE_MINUTES', minutes: -15 })?.endMs).toBe(
      START + 15 * MIN_MS,
    );
    expect(applyBlockCommand(event(23.9), { type: 'RESIZE_MINUTES', minutes: 15 })?.endMs).toBe(
      START + 24 * HOUR_MS,
    );
  });

  it('returns null for commands that are not time changes', () => {
    expect(applyBlockCommand(event(1), { type: 'OPEN' })).toBeNull();
    expect(applyBlockCommand(event(1), { type: 'DELETE' })).toBeNull();
  });
});
