import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';
import { NativeButton } from '../native-button';
import { Tooltip } from '../tooltip/tooltip';

/**
 * Its `label` is the accessible name and the text of its tooltip. The tooltip also takes
 * `tooltipPlacement` (the preferred side: `bottom` in top bars, `right` in a side rail) and
 * `[tooltip]="false"` where visible text already names the button.
 */
@Component({
  selector: 'button[app-icon-button], a[app-icon-button]',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: Tooltip,
      inputs: [
        'appTooltip: label',
        'appTooltipPlacement: tooltipPlacement',
        'appTooltipShortcut: shortcut',
        'appTooltipKeyShortcuts: keyShortcuts',
        'appTooltipEnabled: tooltip',
      ],
    },
  ],
  host: {
    class: 'nt-iconbtn',
    '[class.nt-iconbtn--sm]': 'size() === "sm"',
    '[class.nt-iconbtn--ghost]': 'variant() === "ghost"',
    '[attr.aria-label]': 'label()',
  },
  template: `<app-icon [name]="icon()" />`,
})
export class IconButton extends NativeButton {
  readonly label = input.required<string>();
  readonly icon = input.required<IconName>();
  /** "ghost" drops the edge and fill at rest: close buttons and toolbars. */
  readonly variant = input<'default' | 'ghost'>('default');
  readonly size = input<'md' | 'sm'>('md');
}
