import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { ChoiceOption } from '../choice-option';
import { MenuButton } from '../menu-button/menu-button';
import { uniqueId } from '../unique-id';

@Component({
  selector: 'app-setting-row',
  imports: [MenuButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nt-setting' },
  template: `
    <div class="nt-setting__text">
      <span class="nt-setting__label" [id]="labelId">{{ label() }}</span>
      @if (description()) {
        <span class="nt-setting__desc">{{ description() }}</span>
      }
    </div>
    <div class="nt-setting__control">
      @if (options(); as choices) {
        <app-menu-button
          variant="value"
          mode="choice"
          [options]="choices"
          [label]="label()"
          [heading]="label()"
          [describedBy]="labelId"
          [(value)]="value"
        />
      } @else {
        <ng-content />
      }
    </div>
  `,
})
export class SettingRow<T = string> {
  /** What is adjusted, in one or two words. */
  readonly label = input.required<string>();
  /** What changes, in `text-muted` caption. */
  readonly description = input<string>();
  /** With options the row draws its own value button and menu, and `value` is the chosen one. Without them the control goes inside the row. */
  readonly options = input<readonly ChoiceOption<T>[]>();
  readonly value = model<T | null>(null);

  /** Id of the label: point a control without a text of its own at it with `aria-labelledby`. */
  readonly labelId = uniqueId('setting-label');
}
