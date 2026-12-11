import { EN, TranslationKey } from '../i18n/en';
import { ES } from '../i18n/es';
import { resolveText } from '../i18n/language';
import {
  FOCUSED_EVENT_HELP_ROWS,
  HelpRow,
  calendarHelpRows,
  keycapSymbol,
  shortcutHint,
  shortcutKeyName,
} from './help-rows';
import { SHORTCUT_BINDINGS, ShortcutId } from './key-map';

const symbolsOf = (row: HelpRow): string[] =>
  row.parts.flatMap((part) => (part.kind === 'SYMBOL' ? [part.text] : []));

describe('calendarHelpRows', () => {
  it('has a row per binding, with symbols derived from its keys', () => {
    const rows = calendarHelpRows();
    expect(rows.slice(0, SHORTCUT_BINDINGS.length).map((row) => row.descriptionKey)).toEqual(
      SHORTCUT_BINDINGS.map((binding) => `shortcuts.desc.${binding.id}`),
    );
    const byKey = Object.fromEntries(rows.map((row) => [row.descriptionKey, symbolsOf(row)]));
    expect(byKey['shortcuts.desc.PREVIOUS']).toEqual(['←']);
    expect(byKey['shortcuts.desc.TODAY']).toEqual(['T']);
    expect(byKey['shortcuts.desc.ZOOM_IN']).toEqual(['+', '=']);
    expect(byKey['shortcuts.desc.HELP']).toEqual(['?']);
  });

  it('follows a changed key in the map it is given', () => {
    const changed = SHORTCUT_BINDINGS.map((binding) =>
      binding.id === 'TODAY' ? { ...binding, keys: ['y'] } : binding,
    );
    const row = calendarHelpRows(changed).find((r) => r.descriptionKey === 'shortcuts.desc.TODAY');
    expect(symbolsOf(row!)).toEqual(['Y']);
  });

  it('adds the wheel zoom and day header rows', () => {
    const keys = calendarHelpRows().map((row) => row.descriptionKey);
    expect(keys).toContain('shortcuts.desc.zoomWheel');
    expect(keys).toContain('shortcuts.desc.widenDay');
  });
});

describe('shortcutHint and shortcutKeyName', () => {
  // A Record, so a new ShortcutId fails to compile here until it is listed.
  const ALL_IDS: Record<ShortcutId, true> = {
    PREVIOUS: true,
    NEXT: true,
    TODAY: true,
    WEEK: true,
    THREE_DAYS: true,
    NEW_EVENT: true,
    FOCUS_PANEL: true,
    ZOOM_IN: true,
    ZOOM_OUT: true,
    HELP: true,
  };

  it.each(Object.keys(ALL_IDS) as ShortcutId[])('resolves %s', (id) => {
    expect(shortcutHint(id)).toBeTruthy();
    expect(shortcutKeyName(id)).toBeTruthy();
  });
});

describe('keycapSymbol', () => {
  it('maps arrows to glyphs and uppercases one-character keys', () => {
    expect(keycapSymbol('ArrowRight')).toBe('→');
    expect(keycapSymbol('3')).toBe('3');
    expect(keycapSymbol('n')).toBe('N');
  });
});

describe('help row text', () => {
  const rows = [...calendarHelpRows(), ...FOCUSED_EVENT_HELP_ROWS];

  it('keeps the focused event rows', () => {
    expect(FOCUSED_EVENT_HELP_ROWS).toHaveLength(6);
  });

  it('resolves every description and non-symbol part in EN and ES', () => {
    const keys = rows.flatMap((row) => [
      row.descriptionKey,
      ...row.parts.flatMap((part) => (part.kind === 'SYMBOL' ? [] : [part.key])),
    ]);
    for (const key of keys) {
      expect(EN[key], key).toBeTruthy();
      expect(ES[key], key).toBeTruthy();
    }
  });

  it('reads Spanish key names', () => {
    const keys: TranslationKey[] = [
      'shortcuts.key.delete',
      'shortcuts.key.backspace',
      'shortcuts.key.enter',
      'shortcuts.key.esc',
      'shortcuts.key.shift',
      'shortcuts.key.wheel',
      'shortcuts.or',
    ];
    expect(keys.map((key) => resolveText('ES', key))).toEqual([
      'Supr',
      'Retroceso',
      'Intro',
      'Esc',
      'Mayús',
      'rueda',
      'o',
    ]);
  });
});
