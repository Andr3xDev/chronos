import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { Icon, IconName } from '../icon/icon';
import { Tone } from '../tone';

@Component({
  selector: 'app-card',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nt-card',
    '[class.nt-card--hero]': 'hero()',
    '[class.nt-card--inset]': 'inset()',
  },
  template: `
    @if (heading()) {
      <div class="nt-card__head">
        <div class="nt-card__lead">
          @if (icon(); as iconName) {
            <span class="nt-row__icon" [class]="iconToneClass()" aria-hidden="true">
              <app-icon [name]="iconName" />
            </span>
          }
          @if (headingLevel() === 3) {
            <h3 class="nt-card__title">{{ heading() }}</h3>
          } @else {
            <h2 class="nt-card__title">{{ heading() }}</h2>
          }
        </div>
        <ng-content select="[cardAction]" />
      </div>
    }
    <ng-content />
  `,
})
export class Card {
  /** The header (icon, heading and the `cardAction` slot) only renders when there is a heading. */
  readonly heading = input<string>();
  /** Use 3 when the card sits inside a section with its own h2. */
  readonly headingLevel = input<2 | 3>(2);
  readonly icon = input<IconName>();
  readonly iconTone = input<Exclude<Tone, 'warning'>>('accent');
  /** The main block of a view: bigger radius and padding. */
  readonly hero = input(false, { transform: booleanAttribute });
  /** Sunk to the canvas color, for a panel inside something already on a surface. */
  readonly inset = input(false, { transform: booleanAttribute });

  protected readonly iconToneClass = computed(() => `nt-row__icon--${this.iconTone()}`);
}
