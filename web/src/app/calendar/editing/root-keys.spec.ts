import { mapRootKey } from './root-keys';

const press = (
  name: string,
  target: EventTarget | null = document.body,
  overrides: { ctrlKey?: boolean; defaultPrevented?: boolean } = {},
) =>
  mapRootKey({
    key: name,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    defaultPrevented: false,
    isComposing: false,
    target,
    ...overrides,
  });

const element = (html: string): HTMLElement => {
  const host = document.createElement('div');
  host.innerHTML = html;
  return host.firstElementChild as HTMLElement;
};

describe('mapRootKey', () => {
  it('maps the calendar keys, letters in either case', () => {
    expect(press('ArrowLeft')).toBe('PREVIOUS');
    expect(press('ArrowRight')).toBe('NEXT');
    expect(press('T')).toBe('TODAY');
    expect(press('w')).toBe('WEEK');
    expect(press('3')).toBe('THREE_DAYS');
    expect(press('+')).toBe('ZOOM_IN');
    expect(press('=')).toBe('ZOOM_IN');
    expect(press('-')).toBe('ZOOM_OUT');
    expect(press('n')).toBe('NEW_EVENT');
    expect(press('l')).toBeNull();
  });

  it('ignores modifiers and handled events', () => {
    expect(press('t', document.body, { ctrlKey: true })).toBeNull();
    expect(press('t', document.body, { defaultPrevented: true })).toBeNull();
  });

  it('leaves the keys to inputs and widgets that use them', () => {
    expect(press('n', element('<input />'))).toBeNull();
    expect(press('n', element('<div contenteditable="true"></div>'))).toBeNull();
    expect(
      press('ArrowLeft', element('<div role="radiogroup"><button></button></div>')),
    ).toBeNull();
    const option = element('<ul role="listbox"><li role="option"></li></ul>').firstElementChild;
    expect(press('ArrowRight', option)).toBeNull();
  });

  it('keeps the arrows for a focused block but not the letters', () => {
    const block = element('<div data-event-id="a"><button></button></div>').firstElementChild;
    expect(press('ArrowLeft', block)).toBeNull();
    expect(press('t', block)).toBe('TODAY');
  });
});
