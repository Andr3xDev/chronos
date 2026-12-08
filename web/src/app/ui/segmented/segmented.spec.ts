import { TestBed } from '@angular/core/testing';
import { ChoiceOption } from '../choice-option';
import { Segmented } from './segmented';

const options: ChoiceOption[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week', disabled: true },
  { value: 'month', label: 'Month' },
];

function setup(choices: readonly ChoiceOption[] = options, value: string | null = null) {
  const fixture = TestBed.createComponent(Segmented);
  fixture.componentRef.setInput('label', 'View');
  fixture.componentRef.setInput('options', choices);
  fixture.componentRef.setInput('value', value);
  fixture.detectChanges();
  const buttons: HTMLButtonElement[] = [...fixture.nativeElement.querySelectorAll('button')];
  const press = (button: HTMLElement, key: string) =>
    button.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  return { fixture, segmented: fixture.componentInstance, buttons, press };
}

describe('Segmented', () => {
  it('moves the choice with the arrows, wrapping and skipping a disabled option', () => {
    const { fixture, segmented, buttons, press } = setup(options, 'day');

    press(buttons[0], 'ArrowRight');
    fixture.detectChanges();
    expect(segmented.value()).toBe('month');
    expect(document.activeElement).toBe(buttons[2]);

    press(buttons[2], 'ArrowRight');
    expect(segmented.value()).toBe('day');

    press(buttons[0], 'ArrowLeft');
    expect(segmented.value()).toBe('month');
  });

  it('puts the first enabled option in the Tab order while nothing is chosen', () => {
    const { buttons } = setup([
      { value: 'off', label: 'Off', disabled: true },
      ...options.slice(2),
    ]);

    expect(buttons.map((button) => button.tabIndex)).toEqual([-1, 0]);
  });

  it('is touched when focus leaves the group, not when it moves between its options', () => {
    const { segmented, buttons } = setup(options, 'day');
    const touched = vi.fn();
    segmented.touch.subscribe(touched);
    const focusOut = (from: HTMLElement, to: HTMLElement | null) =>
      from.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: to }));

    focusOut(buttons[0], buttons[2]);
    expect(touched).not.toHaveBeenCalled();

    focusOut(buttons[2], document.body);
    expect(touched).toHaveBeenCalledTimes(1);
  });
});
