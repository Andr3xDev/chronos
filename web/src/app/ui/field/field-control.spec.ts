import { TestBed } from '@angular/core/testing';
import { TextField } from '../text-field/text-field';

/** The shared field logic, seen through the simplest field that uses it. */
function setup(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(TextField);
  fixture.componentRef.setInput('label', 'Title');
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  return {
    message: () => root.querySelector('.nt-field__error')?.textContent?.trim() ?? null,
    invalid: () => root.querySelector('input')!.getAttribute('aria-invalid'),
  };
}

describe('FieldControl', () => {
  const errors = [{ kind: 'required', message: 'Enter a title.' }];

  it('shows the errors of a bound field only once it is touched', () => {
    const untouched = setup({ errors });
    expect(untouched.message()).toBeNull();
    expect(untouched.invalid()).toBeNull();

    const touched = setup({ errors, touched: true });
    expect(touched.message()).toBe('Enter a title.');
    expect(touched.invalid()).toBe('true');
  });

  it('shows an error set by hand at once, ahead of the bound ones', () => {
    const field = setup({ error: 'Taken.', errors, touched: true });

    expect(field.message()).toBe('Taken.');
    expect(field.invalid()).toBe('true');
  });

  it('marks a touched field invalid even when its errors carry no message', () => {
    const field = setup({ errors: [{ kind: 'custom' }], touched: true });

    expect(field.message()).toBeNull();
    expect(field.invalid()).toBe('true');
  });
});
