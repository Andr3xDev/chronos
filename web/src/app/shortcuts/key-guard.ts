export type KeyWidget = 'NONE' | 'ARROW_WIDGET' | 'OPEN_POPUP';

export interface KeyGuardContext {
  readonly key: string;
  readonly ctrl: boolean;
  readonly meta: boolean;
  readonly alt: boolean;
  readonly defaultPrevented: boolean;
  readonly composing: boolean;
  readonly inEditable: boolean;
  readonly widget: KeyWidget;
  /** A popover, dialog or drag owns the keyboard. */
  readonly blocked: boolean;
}

const HORIZONTAL_ARROWS: readonly string[] = ['ArrowLeft', 'ArrowRight'];
const EDITABLE = 'input,textarea,[contenteditable]:not([contenteditable="false"])';
const ARROW_WIDGET = '[role="radiogroup"],[role="slider"],[data-event-id]';
const OPEN_COMBOBOX = '[role="combobox"][aria-expanded="true"]';
const OPEN_POPUP_CONTENT = '[role="listbox"],[role="menu"]';

export function shouldHandleKey(context: KeyGuardContext): boolean {
  if (
    context.ctrl ||
    context.meta ||
    context.alt ||
    context.defaultPrevented ||
    context.composing ||
    context.inEditable ||
    context.blocked ||
    context.widget === 'OPEN_POPUP'
  ) {
    return false;
  }
  return !(context.widget === 'ARROW_WIDGET' && HORIZONTAL_ARROWS.includes(context.key));
}

/** The DOM facts of the key press that the guard needs. */
export function describeKeyTarget(
  event: Pick<KeyboardEvent, 'target'>,
): Pick<KeyGuardContext, 'inEditable' | 'widget'> {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return { inEditable: false, widget: 'NONE' };
  const inEditable = target.closest(EDITABLE) !== null;
  if (target.closest(`${OPEN_COMBOBOX},${OPEN_POPUP_CONTENT}`)) {
    return { inEditable, widget: 'OPEN_POPUP' };
  }
  return { inEditable, widget: target.closest(ARROW_WIDGET) ? 'ARROW_WIDGET' : 'NONE' };
}
