import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { formatClock } from '../calendar/time/format-time';
import { colorSurface } from '../block-style/block-style-defaults';
import { BlockColor } from '../block-style/block-style.model';
import { LanguageService } from '../i18n/language.service';
import { Icon, IconName } from '../ui/icon/icon';

const PREVIEW_MINUTE = 9 * 60;

/** What a block looks like in the grid: the surface color, a text and a time. Decorative only. */
@Component({
  selector: 'app-block-preview',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './block-preview.css',
  host: { 'aria-hidden': 'true', '[style.--preview-color]': 'surface()' },
  template: `
    <span class="line">
      <span class="text">{{ text() }}</span>
      @if (icon(); as iconName) {
        <app-icon class="icon" [name]="iconName" size="sm" />
      }
    </span>
    <span class="time">{{ time() }}</span>
  `,
})
export class BlockPreview {
  readonly color = input.required<BlockColor>();
  readonly text = input.required<string>();
  readonly icon = input<IconName>();

  private readonly language = inject(LanguageService);

  protected readonly surface = computed(() => colorSurface(this.color()));
  protected readonly time = computed(() =>
    formatClock(PREVIEW_MINUTE, {
      am: this.language.t('calendar.am'),
      pm: this.language.t('calendar.pm'),
    }),
  );
}
