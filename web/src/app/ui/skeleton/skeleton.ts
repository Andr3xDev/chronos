import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';

const LAST_LINE_WIDTH = '60%';

@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nt-skeleton', 'aria-hidden': 'true' },
  template: `
    @for (width of lineWidths(); track $index) {
      <i [style.width]="width" [style.height]="height()"></i>
    }
  `,
})
export class Skeleton {
  /** Number of lines; the last one is shorter, like a paragraph. */
  readonly lines = input(1, { transform: numberAttribute });
  /** Any CSS length, ideally a token such as `var(--space-48)`. */
  readonly width = input('100%');
  readonly height = input<string>();

  protected readonly lineWidths = computed(() => {
    const widths = new Array<string>(this.lines()).fill(this.width());
    if (widths.length > 1) widths[widths.length - 1] = LAST_LINE_WIDTH;
    return widths;
  });
}
