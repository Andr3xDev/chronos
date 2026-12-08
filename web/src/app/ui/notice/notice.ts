import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Icon, IconName } from '../icon/icon';
import { IconButton } from '../icon-button/icon-button';
import { StateTone } from '../tone';

const TONE_ICONS: Record<StateTone, IconName> = {
  neutral: 'info',
  info: 'info',
  success: 'check',
  warning: 'warning',
  danger: 'error',
};

@Component({
  selector: 'app-notice',
  imports: [Icon, IconButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './notice.css',
  host: { class: 'nt-notice', '[class]': 'toneClass()', '[attr.role]': 'role()' },
  template: `
    <span class="nt-notice__icon" aria-hidden="true"><app-icon [name]="iconName()" /></span>
    <div class="nt-notice__text">
      @if (heading()) {
        <span class="nt-notice__title">{{ heading() }}</span>
      }
      <div class="nt-notice__body"><ng-content /></div>
      <div class="nt-notice__action"><ng-content select="[noticeAction]" /></div>
    </div>
    @if (closeLabel(); as label) {
      <button
        app-icon-button
        class="nt-notice__close"
        variant="ghost"
        size="sm"
        icon="close"
        [label]="label"
        (click)="closed.emit()"
      ></button>
    }
  `,
})
export class Notice {
  /** Sets the icon square only: the box itself stays neutral. */
  readonly tone = input<StateTone>('info');
  readonly heading = input<string>();
  /** Adds a dismiss button, named by this text. */
  readonly closeLabel = input<string>();
  /** Use "status" or "alert" only when the notice answers something the person just did. */
  readonly role = input<'status' | 'alert'>();
  readonly closed = output<void>();

  protected readonly toneClass = computed(() => `nt-notice--${this.tone()}`);
  protected readonly iconName = computed(() => TONE_ICONS[this.tone()]);
}
