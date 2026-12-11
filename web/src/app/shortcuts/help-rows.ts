import { TranslationKey } from '../i18n/en';
import { SHORTCUT_BINDINGS, ShortcutBinding, ShortcutId } from './key-map';

/** `SYMBOL` reads the same in every language; the others are dictionary keys. */
export type HelpPart =
  | { readonly kind: 'SYMBOL'; readonly text: string; readonly nameKey?: TranslationKey }
  | { readonly kind: 'NAMED_KEY'; readonly key: TranslationKey }
  | { readonly kind: 'TEXT'; readonly key: TranslationKey };

export interface HelpRow {
  readonly descriptionKey: TranslationKey;
  readonly parts: readonly HelpPart[];
}

const GLYPH_BY_KEY: Readonly<Record<string, string>> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
};

export function keycapSymbol(key: string): string {
  return GLYPH_BY_KEY[key] ?? (key.length === 1 ? key.toUpperCase() : key);
}

/** The keycap text of a shortcut's first key, for a tooltip hint. */
export function shortcutHint(id: ShortcutId): string {
  return keycapSymbol(SHORTCUT_BINDINGS.find((binding) => binding.id === id)!.keys[0]);
}

/**
 * The `aria-keyshortcuts` key name of a shortcut. `+` is skipped: it is that attribute's own
 * separator, and every binding that has it also has an unambiguous alternative (`=`).
 */
export function shortcutKeyName(id: ShortcutId): string {
  return SHORTCUT_BINDINGS.find((binding) => binding.id === id)!.keys.find((key) => key !== '+')!;
}

/** Screen readers get a name for glyphs they would read as raw symbols. */
const NAME_KEY_BY_GLYPH: Readonly<Record<string, TranslationKey>> = {
  '←': 'shortcuts.key.arrowLeft',
  '→': 'shortcuts.key.arrowRight',
  '↑': 'shortcuts.key.arrowUp',
  '↓': 'shortcuts.key.arrowDown',
};

const symbol = (text: string): HelpPart => ({
  kind: 'SYMBOL',
  text,
  nameKey: NAME_KEY_BY_GLYPH[text],
});
const namedKey = (key: TranslationKey): HelpPart => ({ kind: 'NAMED_KEY', key });
const text = (key: TranslationKey): HelpPart => ({ kind: 'TEXT', key });

const OR = text('shortcuts.or');
const PLUS = text('shortcuts.plus');

/** One row per binding, so a changed key shows in the dialog without another edit. */
export function calendarHelpRows(
  bindings: readonly ShortcutBinding[] = SHORTCUT_BINDINGS,
): readonly HelpRow[] {
  const bindingRows = bindings.map((binding): HelpRow => ({
    descriptionKey: `shortcuts.desc.${binding.id}`,
    parts: binding.keys.flatMap((key, index) => [
      ...(index > 0 ? [OR] : []),
      symbol(keycapSymbol(key)),
    ]),
  }));
  return [
    ...bindingRows,
    {
      descriptionKey: 'shortcuts.desc.zoomWheel',
      parts: [namedKey('shortcuts.key.shift'), PLUS, namedKey('shortcuts.key.wheel')],
    },
    { descriptionKey: 'shortcuts.desc.widenDay', parts: [text('shortcuts.click')] },
  ];
}

/** The keys of a focused event are handled by `block-keys`; this list only documents them. */
export const FOCUSED_EVENT_HELP_ROWS: readonly HelpRow[] = [
  { descriptionKey: 'shortcuts.focused.open', parts: [namedKey('shortcuts.key.enter')] },
  { descriptionKey: 'shortcuts.focused.moveTime', parts: [symbol('↑'), symbol('↓')] },
  {
    descriptionKey: 'shortcuts.focused.resize',
    parts: [namedKey('shortcuts.key.shift'), PLUS, symbol('↑'), symbol('↓')],
  },
  { descriptionKey: 'shortcuts.focused.moveDay', parts: [symbol('←'), symbol('→')] },
  {
    descriptionKey: 'shortcuts.focused.delete',
    parts: [namedKey('shortcuts.key.delete'), OR, namedKey('shortcuts.key.backspace')],
  },
  { descriptionKey: 'shortcuts.focused.close', parts: [namedKey('shortcuts.key.esc')] },
];
