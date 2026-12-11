import { SHORTCUT_BINDINGS, matchShortcut } from './key-map';

describe('matchShortcut', () => {
  it('matches a letter typed in uppercase (Caps Lock or Shift)', () => {
    expect(matchShortcut('T')?.id).toBe('TODAY');
    expect(matchShortcut('L')?.id).toBe('FOCUS_PANEL');
  });

  it('keeps HELP as the only global shortcut', () => {
    expect(matchShortcut('?')?.scope).toBe('GLOBAL');
    expect(SHORTCUT_BINDINGS.filter((b) => b.scope === 'GLOBAL').map((b) => b.id)).toEqual([
      'HELP',
    ]);
  });

  it('treats = as zoom in', () => {
    expect(matchShortcut('=')?.id).toBe('ZOOM_IN');
  });

  it('returns null for an unknown key', () => {
    expect(matchShortcut('x')).toBeNull();
    expect(matchShortcut('Enter')).toBeNull();
  });
});
