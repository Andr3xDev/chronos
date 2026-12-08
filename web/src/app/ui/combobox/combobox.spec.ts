import { TestBed } from '@angular/core/testing';
import { ChoiceOption } from '../choice-option';
import { Combobox } from './combobox';

const options: ChoiceOption[] = [
  { value: 'coffee', label: 'Café' },
  { value: 'tea', label: 'Té' },
];

function setup(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(Combobox);
  const withDefaults = { label: 'Drink', emptyText: 'None', options, ...inputs };
  for (const [name, value] of Object.entries(withDefaults)) {
    fixture.componentRef.setInput(name, value);
  }
  const queries = vi.fn();
  fixture.componentInstance.queryChange.subscribe(queries);
  fixture.detectChanges();
  const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const type = async (text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
  };
  const shown = () =>
    [...document.querySelectorAll('[role=option]')].map((option) => option.textContent!.trim());
  return { fixture, combobox: fixture.componentInstance, input, queries, settle, type, shown };
}

describe('Combobox', () => {
  it('narrows the list by what is typed, ignoring case and accents, and reports the query', async () => {
    const { input, queries, settle, type, shown } = setup();
    input.click();
    await settle();
    expect(shown()).toEqual(['Café', 'Té']);

    await type('CAFE');

    expect(shown()).toEqual(['Café']);
    expect(queries).toHaveBeenLastCalledWith('CAFE');
  });

  it('puts the chosen label back and resets the query when the list closes without a choice', async () => {
    const { input, queries, settle, type } = setup({ value: 'coffee' });
    await settle();
    expect(input.value).toBe('Café');

    input.click();
    await settle();
    expect(input.value).toBe('');

    await type('te');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();

    expect(input.value).toBe('Café');
    expect(queries).toHaveBeenLastCalledWith('');
  });

  it('keeps the chosen label when the options that arrive next no longer contain it', async () => {
    const { fixture, input, settle, type } = setup({ filter: false });
    input.click();
    await settle();
    await type('caf');

    (document.querySelector('[role=option]') as HTMLElement).click();
    await settle();
    fixture.componentRef.setInput('options', [{ value: 'tea', label: 'Té' }]);
    await settle();

    expect(input.value).toBe('Café');
  });
});
