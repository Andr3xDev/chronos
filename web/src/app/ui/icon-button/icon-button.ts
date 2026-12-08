import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';
import { NativeButton } from '../native-button';

@Component({
  selector: 'button[app-icon-button], a[app-icon-button]',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nt-iconbtn',
    '[class.nt-iconbtn--sm]': 'size() === "sm"',
    '[class.nt-iconbtn--ghost]': 'variant() === "ghost"',
    '[attr.aria-label]': 'label()',
  },
  template: `<app-icon [name]="icon()" />`,
})
export class IconButton extends NativeButton {
  /** The accessible name. nuytek also shows it in a tooltip, which arrives with the Tooltip component. */
  readonly label = input.required<string>();
  readonly icon = input.required<IconName>();
  /** "ghost" drops the edge and fill at rest: close buttons and toolbars. */
  readonly variant = input<'default' | 'ghost'>('default');
  readonly size = input<'md' | 'sm'>('md');
}
