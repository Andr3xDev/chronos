export type RootCommand =
  'PREVIOUS' | 'NEXT' | 'TODAY' | 'WEEK' | 'THREE_DAYS' | 'ZOOM_IN' | 'ZOOM_OUT' | 'NEW_EVENT';

export interface RootKeyInput {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  readonly defaultPrevented: boolean;
  readonly isComposing: boolean;
  readonly target: EventTarget | null;
}

const COMMAND_BY_KEY: Readonly<Record<string, RootCommand>> = {
  ArrowLeft: 'PREVIOUS',
  ArrowRight: 'NEXT',
  t: 'TODAY',
  w: 'WEEK',
  '3': 'THREE_DAYS',
  '+': 'ZOOM_IN',
  '=': 'ZOOM_IN',
  '-': 'ZOOM_OUT',
  n: 'NEW_EVENT',
};

/** Widgets that use these keys themselves. */
const OWN_KEYS_WIDGET =
  '[role="combobox"],[role="listbox"],[role="menu"],[role="radiogroup"],[role="slider"]';
const TEXT_INPUT = 'input,textarea,select,[contenteditable]:not([contenteditable="false"])';
/** A focused block moves with the arrows. */
const BLOCK = '[data-event-id]';

/** The calendar-wide command for a key, or `null` when the key is not one or the focus owns it. */
export function mapRootKey(input: RootKeyInput): RootCommand | null {
  if (input.defaultPrevented || input.isComposing || input.ctrlKey || input.metaKey || input.altKey)
    return null;
  const command = COMMAND_BY_KEY[input.key.length === 1 ? input.key.toLowerCase() : input.key];
  if (!command) return null;
  const target = input.target instanceof Element ? input.target : null;
  if (target?.closest(`${TEXT_INPUT},${OWN_KEYS_WIDGET}`)) return null;
  const isArrow = command === 'PREVIOUS' || command === 'NEXT';
  if (isArrow && target?.closest(BLOCK)) return null;
  return command;
}
