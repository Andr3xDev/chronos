import { SHORTCUT_BINDINGS, matchShortcut } from './key-map';

describe('matchShortcut', () => {
  it('maps every shortcut key', () => {
    const matched = Object.fromEntries(
      ['ArrowLeft', 'ArrowRight', 't', 'w', '3', 'n', 'l', '+', '-', '?'].map((key) => [
        key,
        matchShortcut(key)?.id,
      ]),
    );
    expect(matched).toEqual({
      ArrowLeft: 'PREVIOUS',
      ArrowRight: 'NEXT',
      t: 'TODAY',
      w: 'WEEK',
      '3': 'THREE_DAYS',
      n: 'NEW_EVENT',
      l: 'FOCUS_PANEL',
      '+': 'ZOOM_IN',
      '-': 'ZOOM_OUT',
      '?': 'HELP',
    });
  });

  it('treats = as zoom in', () => {
    expect(matchShortcut('=')?.id).toBe('ZOOM_IN');
  });

  it('matches a letter typed in uppercase (Caps Lock or Shift)', () => {
    expect(matchShortcut('T')?.id).toBe('TODAY');
    expect(matchShortcut('L')?.id).toBe('FOCUS_PANEL');
  });

  it('matches the keys Shift produces', () => {
    expect(matchShortcut('?')?.scope).toBe('GLOBAL');
    expect(matchShortcut('+')?.id).toBe('ZOOM_IN');
  });

  it('returns null for an unknown key', () => {
    expect(matchShortcut('x')).toBeNull();
    expect(matchShortcut('Enter')).toBeNull();
  });

  it('makes help the only global shortcut', () => {
    const globals = SHORTCUT_BINDINGS.filter((binding) => binding.scope === 'GLOBAL');
    expect(globals.map((binding) => binding.id)).toEqual(['HELP']);
  });
});
