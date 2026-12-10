export type ShortcutId =
  | 'PREVIOUS'
  | 'NEXT'
  | 'TODAY'
  | 'WEEK'
  | 'THREE_DAYS'
  | 'NEW_EVENT'
  | 'FOCUS_PANEL'
  | 'ZOOM_IN'
  | 'ZOOM_OUT'
  | 'HELP';

export interface ShortcutBinding {
  readonly id: ShortcutId;
  /** `event.key` values; a one-character key is matched in lowercase. */
  readonly keys: readonly string[];
  readonly scope: 'GLOBAL' | 'CALENDAR';
}

/** Single source for the handler and the help dialog, so they cannot drift apart. */
export const SHORTCUT_BINDINGS: readonly ShortcutBinding[] = [
  { id: 'PREVIOUS', keys: ['ArrowLeft'], scope: 'CALENDAR' },
  { id: 'NEXT', keys: ['ArrowRight'], scope: 'CALENDAR' },
  { id: 'TODAY', keys: ['t'], scope: 'CALENDAR' },
  { id: 'WEEK', keys: ['w'], scope: 'CALENDAR' },
  { id: 'THREE_DAYS', keys: ['3'], scope: 'CALENDAR' },
  { id: 'NEW_EVENT', keys: ['n'], scope: 'CALENDAR' },
  { id: 'FOCUS_PANEL', keys: ['l'], scope: 'CALENDAR' },
  // `=` is the unshifted key of `+` on most layouts.
  { id: 'ZOOM_IN', keys: ['+', '='], scope: 'CALENDAR' },
  { id: 'ZOOM_OUT', keys: ['-'], scope: 'CALENDAR' },
  { id: 'HELP', keys: ['?'], scope: 'GLOBAL' },
];

/** The binding for an `event.key`; letters match in either case. */
export function matchShortcut(key: string): ShortcutBinding | null {
  const normalized = key.length === 1 ? key.toLowerCase() : key;
  return SHORTCUT_BINDINGS.find((binding) => binding.keys.includes(normalized)) ?? null;
}
