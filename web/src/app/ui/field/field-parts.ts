import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';

/** The label of a field and its required mark. `display: contents` keeps it a direct child of `.nt-field`. */
@Component({
  selector: 'app-field-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './field-parts.css',
  template: `
    <label
      class="nt-field__label"
      [class.nt-sr]="hidden()"
      [attr.for]="controlId()"
      [attr.id]="id()"
    >
      {{ text() }}
      @if (required()) {
        <span class="nt-field__req" aria-hidden="true"> *</span>
      }
    </label>
  `,
})
export class FieldLabel {
  readonly text = input.required<string>();
  readonly required = input(false);
  /** The control the label names. A control that is not a native input names itself with `aria-labelledby` to `id`. */
  readonly controlId = input<string>();
  readonly id = input<string>();
  /** Hidden from sight but still the control's accessible name. */
  readonly hidden = input(false);
}

/** The line under a field: the error, which replaces the hint while there is one. */
@Component({
  selector: 'app-field-message',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './field-parts.css',
  template: `
    @if (error(); as message) {
      <span class="nt-field__error" [id]="id()">
        <app-icon name="error" />
        {{ message }}
      </span>
    } @else if (hint()) {
      <span class="nt-field__hint" [id]="id()">{{ hint() }}</span>
    }
  `,
})
export class FieldMessage {
  readonly id = input.required<string>();
  readonly error = input<string>();
  readonly hint = input<string>();
}
