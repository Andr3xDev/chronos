import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';
import { CategoryTone, Tone } from '../tone';

@Component({
  selector: 'app-chip',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nt-chip', '[class]': 'toneClass()' },
  template: `
    @if (icon(); as iconName) {
      <app-icon [name]="iconName" size="sm" />
    }
    <ng-content />
  `,
})
export class Chip {
  /** A chip states a fact and is never interactive; filtering uses a Segmented or a Menu. */
  readonly tone = input<Tone | CategoryTone>('neutral');
  readonly icon = input<IconName>();

  protected readonly toneClass = computed(() => `nt-chip--${this.tone()}`);
}
