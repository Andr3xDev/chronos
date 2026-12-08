import { Directive, booleanAttribute, computed, input, output } from '@angular/core';
import { ValidationError } from '@angular/forms/signals';
import { uniqueId } from '../unique-id';

/**
 * What every labelled field shares: label, hint, error, required, disabled and the Signal Forms
 * state (`touched`, `errors`) that a bound `[formField]` feeds in. A field supplies its own `value`.
 */
@Directive({
  host: { class: 'nt-field', '[class.nt-field--error]': 'showsInvalid()' },
})
export abstract class FieldControl {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  /** An error set by hand. Errors from a bound form field show once it is touched. */
  readonly error = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly name = input('');
  readonly touched = input(false, { transform: booleanAttribute });
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touch = output<void>();

  protected readonly controlId: string;
  protected readonly messageId: string;

  protected readonly errorMessage = computed(
    () =>
      this.error() ??
      (this.touched() ? this.errors().find((error) => error.message)?.message : undefined),
  );
  /** A touched field with errors is invalid even when none of them has a message to show. */
  protected readonly showsInvalid = computed(
    () => !!this.error() || (this.touched() && this.errors().length > 0),
  );
  protected readonly describedBy = computed(() =>
    this.errorMessage() || this.hint() ? this.messageId : null,
  );

  protected constructor(idPrefix: string) {
    this.controlId = uniqueId(idPrefix);
    this.messageId = `${this.controlId}-message`;
  }
}
