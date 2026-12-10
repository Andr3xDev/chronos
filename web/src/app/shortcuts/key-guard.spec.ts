import { KeyGuardContext, describeKeyTarget, shouldHandleKey } from './key-guard';

const press = (overrides: Partial<KeyGuardContext> = {}) =>
  shouldHandleKey({
    key: 't',
    ctrl: false,
    meta: false,
    alt: false,
    defaultPrevented: false,
    composing: false,
    inEditable: false,
    widget: 'NONE',
    blocked: false,
    ...overrides,
  });

const describeHtml = (html: string) => {
  const host = document.createElement('div');
  host.innerHTML = html;
  return describeKeyTarget({ target: host.querySelector('[data-target]') });
};

describe('shouldHandleKey', () => {
  it('handles a plain key', () => {
    expect(press()).toBe(true);
    expect(press({ key: '?' })).toBe(true);
  });

  it('ignores each blocking state', () => {
    expect(press({ ctrl: true })).toBe(false);
    expect(press({ meta: true })).toBe(false);
    expect(press({ alt: true })).toBe(false);
    expect(press({ inEditable: true })).toBe(false);
    expect(press({ blocked: true })).toBe(false);
    expect(press({ defaultPrevented: true })).toBe(false);
    expect(press({ composing: true })).toBe(false);
  });

  it('blocks only the horizontal arrows over a radiogroup or slider', () => {
    expect(press({ widget: 'ARROW_WIDGET', key: 'ArrowLeft' })).toBe(false);
    expect(press({ widget: 'ARROW_WIDGET', key: 'ArrowRight' })).toBe(false);
    expect(press({ widget: 'ARROW_WIDGET', key: 't' })).toBe(true);
    expect(press({ widget: 'ARROW_WIDGET', key: '?' })).toBe(true);
  });

  it('blocks every key over an open popup', () => {
    expect(press({ widget: 'OPEN_POPUP', key: 'w' })).toBe(false);
    expect(press({ widget: 'OPEN_POPUP', key: 'ArrowLeft' })).toBe(false);
  });
});

describe('describeKeyTarget', () => {
  it('reads inputs, textareas and editable elements as editable', () => {
    expect(describeHtml('<input data-target />').inEditable).toBe(true);
    expect(describeHtml('<textarea data-target></textarea>').inEditable).toBe(true);
    expect(describeHtml('<div contenteditable="true" data-target></div>').inEditable).toBe(true);
  });

  it('does not block a closed select, closed combobox or plain button', () => {
    expect(describeHtml('<select data-target></select>')).toEqual({
      inEditable: false,
      widget: 'NONE',
    });
    expect(
      describeHtml('<button role="combobox" aria-expanded="false" data-target></button>'),
    ).toEqual({
      inEditable: false,
      widget: 'NONE',
    });
    expect(describeHtml('<button data-target></button>').widget).toBe('NONE');
  });

  it('flags a radiogroup or slider as an arrow widget', () => {
    expect(describeHtml('<div role="radiogroup"><button data-target></button></div>').widget).toBe(
      'ARROW_WIDGET',
    );
    expect(describeHtml('<div role="slider" data-target></div>').widget).toBe('ARROW_WIDGET');
  });

  it('flags an event block and its children as an arrow widget', () => {
    expect(describeHtml('<div data-event-id="e1" data-target></div>').widget).toBe('ARROW_WIDGET');
    expect(describeHtml('<div data-event-id="e1"><button data-target></button></div>').widget).toBe(
      'ARROW_WIDGET',
    );
  });

  it('flags an expanded combobox and the inside of a listbox or menu as an open popup', () => {
    expect(
      describeHtml('<button role="combobox" aria-expanded="true" data-target></button>').widget,
    ).toBe('OPEN_POPUP');
    expect(describeHtml('<ul role="listbox"><li role="option" data-target></li></ul>').widget).toBe(
      'OPEN_POPUP',
    );
    expect(
      describeHtml('<div role="menu"><button role="menuitem" data-target></button></div>').widget,
    ).toBe('OPEN_POPUP');
  });

  it('treats a non-element target as plain', () => {
    expect(describeKeyTarget({ target: document })).toEqual({ inEditable: false, widget: 'NONE' });
  });
});
