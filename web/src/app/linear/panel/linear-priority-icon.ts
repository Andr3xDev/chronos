import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Priority } from '../linear-item.model';

const LIT_BARS: Record<Exclude<Priority, 'URGENT'>, number> = {
  NONE: 0,
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
};

/** Three bars (lit by level) or a red square with `!` for urgent; a separate component because the bars need two colors. */
@Component({
  selector: 'app-linear-priority-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './linear-priority-icon.css',
  template: `
    @if (priority() === 'URGENT') {
      <svg
        class="urgent"
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M12 7v6M12 17h.01" />
      </svg>
    } @else {
      <svg viewBox="0 0 24 24" aria-hidden="true" stroke="none">
        <rect class="bar" [class.lit]="litBars() >= 1" x="3" y="14" width="4" height="7" rx="1" />
        <rect class="bar" [class.lit]="litBars() >= 2" x="10" y="9" width="4" height="12" rx="1" />
        <rect class="bar" [class.lit]="litBars() >= 3" x="17" y="4" width="4" height="17" rx="1" />
      </svg>
    }
  `,
})
export class LinearPriorityIcon {
  readonly priority = input.required<Priority>();

  protected readonly litBars = computed(() => {
    const priority = this.priority();
    return priority === 'URGENT' ? 0 : LIT_BARS[priority];
  });
}
