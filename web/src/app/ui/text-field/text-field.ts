import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  input,
  model,
  viewChild,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { FieldControl } from '../field/field-control';
import { FieldLabel, FieldMessage } from '../field/field-parts';

/**
 * Text input with its label, hint and error. Works on its own (`[(value)]`) and as a
 * Signal Forms control (`[formField]`), which feeds it `required`, `disabled`, `errors` and `touched`.
 */
@Component({
  selector: 'app-text-field',
  imports: [FieldLabel, FieldMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-field-label
      [text]="label()"
      [required]="required()"
      [controlId]="controlId"
      [hidden]="hideLabel()"
    />
    <input
      #field
      class="nt-field__input"
      [class.nt-field__input--mono]="mono()"
      [id]="controlId"
      [type]="type()"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() || null"
      [attr.maxlength]="maxlength() ?? null"
      [value]="value()"
      [disabled]="disabled()"
      [attr.aria-required]="required() || null"
      [attr.aria-invalid]="showsInvalid() ? 'true' : null"
      [attr.aria-describedby]="describedBy()"
      (input)="value.set(field.value)"
      (blur)="touch.emit()"
    />
    <app-field-message [id]="messageId" [error]="errorMessage()" [hint]="hint()" />
  `,
})
export class TextField extends FieldControl implements FormValueControl<string> {
  /** Monospace, for codes and data. */
  readonly mono = input(false, { transform: booleanAttribute });
  /** For a field whose purpose the layout already shows; the label stays its accessible name. */
  readonly hideLabel = input(false, { transform: booleanAttribute });
  readonly type = input<'text' | 'email' | 'password' | 'url'>('text');
  readonly placeholder = input<string>();
  /** The most characters the person can type. */
  readonly maxlength = input<number>();

  readonly value = model('');

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  constructor() {
    super('text-field');
  }

  focus(options?: FocusOptions): void {
    this.field().nativeElement.focus(options);
  }
}
