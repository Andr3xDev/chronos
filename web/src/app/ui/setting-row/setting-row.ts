import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { uniqueId } from '../unique-id';

@Component({
  selector: 'app-setting-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nt-setting' },
  template: `
    <div class="nt-setting__text">
      <span class="nt-setting__label" [id]="labelId">{{ label() }}</span>
      @if (description()) {
        <span class="nt-setting__desc">{{ description() }}</span>
      }
    </div>
    <div class="nt-setting__control"><ng-content /></div>
  `,
})
export class SettingRow {
  /** What is adjusted, in one or two words. */
  readonly label = input.required<string>();
  /** What changes, in `text-muted` caption. */
  readonly description = input<string>();

  /** Id of the label: point a control without a text of its own at it with `aria-labelledby`. */
  readonly labelId = uniqueId('setting-label');
}
