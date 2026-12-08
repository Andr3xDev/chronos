import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { Icon, IconName } from '../icon/icon';
import { NativeButton } from '../native-button';

@Component({
  selector: 'button[app-button], a[app-button]',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nt-btn',
    '[class]': 'variantClass()',
    '[class.nt-btn--sm]': 'size() === "sm"',
    '[class.nt-btn--loading]': 'loading()',
    '[attr.aria-busy]': 'loading() || null',
  },
  template: `
    @if (loading()) {
      <span class="nt-spinner" aria-hidden="true"></span>
    } @else if (icon(); as iconName) {
      <app-icon [name]="iconName" />
    }
    <span class="nt-btn__label"><ng-content /></span>
  `,
})
export class Button extends NativeButton {
  /** A button without a variant is secondary: the one primary of a view is chosen on purpose. */
  readonly variant = input<'primary' | 'secondary' | 'ghost' | 'danger'>('secondary');
  readonly size = input<'md' | 'sm'>('md');
  readonly icon = input<IconName>();
  /** Swaps the icon for a spinner and blocks clicks while an action runs. */
  readonly loading = input(false, { transform: booleanAttribute });

  protected readonly variantClass = computed(() => `nt-btn--${this.variant()}`);
  protected override readonly blocked = computed(() => this.disabled() || this.loading());
}
