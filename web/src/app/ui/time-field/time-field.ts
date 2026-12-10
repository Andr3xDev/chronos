import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { FieldControl } from '../field/field-control';
import { FieldLabel, FieldMessage } from '../field/field-parts';
import { parseTime } from './parse-time';

/**
 * A text field for a time of day. `value` is the minute of day (0 to 1439), `null` when empty.
 * The text is the field's own: the model changes only on commit (blur or Enter), never per
 * keystroke, and text that does not parse goes back to the current value. The field holds no
 * text of its own language: the page passes `format`. A Signal Forms control or `[(value)]`.
 */
@Component({
  selector: 'app-time-field',
  imports: [FieldLabel, FieldMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-field-label [text]="label()" [required]="required()" [controlId]="controlId" />
    <input
      #field
      class="nt-field__input nt-field__input--mono"
      type="text"
      inputmode="text"
      autocomplete="off"
      [id]="controlId"
      [attr.name]="name() || null"
      [value]="text()"
      [disabled]="disabled()"
      [attr.aria-required]="required() || null"
      [attr.aria-invalid]="showsInvalid() ? 'true' : null"
      [attr.aria-describedby]="describedBy()"
      (input)="edit(field.value)"
      (focus)="focused = true"
      (blur)="leave()"
      (keydown.enter)="enter($event)"
    />
    <app-field-message [id]="messageId" [error]="errorMessage()" [hint]="hint()" />
  `,
})
export class TimeField extends FieldControl implements FormValueControl<number | null> {
  /** Text for a minute of day, such as "9:30 PM". */
  readonly format = input.required<(minute: number) => string>();

  readonly value = model<number | null>(null);

  protected readonly text = signal('');
  protected focused = false;
  private edited = false;

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  constructor() {
    super('time-field');
    // A value that changes from outside (a failed save reverting) must not overwrite what the user is typing.
    effect(() => {
      const value = this.value();
      const format = this.format();
      untracked(() => {
        if (!(this.focused && this.edited)) this.text.set(value === null ? '' : format(value));
      });
    });
  }

  focus(options?: FocusOptions): void {
    this.field().nativeElement.focus(options);
  }

  /** Applies the typed text now; the popover calls it before it closes. */
  commit(): void {
    const parsed = this.edited ? parseTime(this.text()) : null;
    this.edited = false;
    if (parsed !== null && parsed !== this.value()) this.value.set(parsed);
    const shown = parsed ?? this.value();
    this.text.set(shown === null ? '' : this.format()(shown));
  }

  protected edit(text: string): void {
    this.edited = true;
    this.text.set(text);
  }

  protected enter(event: Event): void {
    event.preventDefault();
    this.commit();
  }

  protected leave(): void {
    this.focused = false;
    this.commit();
    this.touch.emit();
  }
}
