import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';
import { Icon } from '../icon/icon';
import { uniqueId } from '../unique-id';

/**
 * Text input with its label, hint and error. Works on its own (`[(value)]`) and as a
 * Signal Forms control (`[formField]`), which feeds it `required`, `disabled`, `errors` and `touched`.
 */
@Component({
  selector: 'app-text-field',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nt-field', '[class.nt-field--error]': 'showsInvalid()' },
  template: `
    <label class="nt-field__label" [for]="inputId">
      {{ label() }}
      @if (required()) {
        <span class="nt-field__req" aria-hidden="true"> *</span>
      }
    </label>
    <input
      #field
      class="nt-field__input"
      [class.nt-field__input--mono]="mono()"
      [id]="inputId"
      [type]="type()"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() || null"
      [value]="value()"
      [disabled]="disabled()"
      [attr.aria-required]="required() || null"
      [attr.aria-invalid]="showsInvalid() ? 'true' : null"
      [attr.aria-describedby]="errorMessage() || hint() ? messageId : null"
      (input)="value.set(field.value)"
      (blur)="touch.emit()"
    />
    @if (errorMessage(); as message) {
      <span class="nt-field__error" [id]="messageId">
        <app-icon name="error" />
        {{ message }}
      </span>
    } @else if (hint()) {
      <span class="nt-field__hint" [id]="messageId">{{ hint() }}</span>
    }
  `,
})
export class TextField implements FormValueControl<string> {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  /** An error set by hand. Errors from a bound form field show once it is touched. */
  readonly error = input<string>();
  /** Monospace, for codes and data. */
  readonly mono = input(false, { transform: booleanAttribute });
  readonly type = input<'text' | 'email' | 'password' | 'url'>('text');
  readonly placeholder = input<string>();

  readonly value = model('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly name = input('');
  readonly touched = input(false, { transform: booleanAttribute });
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touch = output<void>();

  protected readonly inputId = uniqueId('text-field');
  protected readonly messageId = `${this.inputId}-message`;
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  protected readonly errorMessage = computed(
    () =>
      this.error() ??
      (this.touched() ? this.errors().find((error) => error.message)?.message : undefined),
  );
  /** A touched field with errors is invalid even when none of them has a message to show. */
  protected readonly showsInvalid = computed(
    () => !!this.error() || (this.touched() && this.errors().length > 0),
  );

  focus(options?: FocusOptions): void {
    this.field().nativeElement.focus(options);
  }
}
