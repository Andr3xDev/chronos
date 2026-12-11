import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BlockStyleStore } from '../block-style/block-style-store';
import { BlockColor } from '../block-style/block-style.model';
import { isLabelColor, labelColor, labelColorBlocker } from '../block-style/color-rules';
import { interpolate } from '../i18n/interpolate';
import { LanguageService } from '../i18n/language.service';
import { LinearLabel } from '../linear/linear-item.model';
import { Chip } from '../ui/chip/chip';
import { colorChoices } from './color-menu-options';
import { ColorSwatches } from './color-swatches';

/** One Linear label with the color it shows in the panel. */
@Component({
  selector: 'app-label-row',
  imports: [Chip, ColorSwatches],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nt-setting' },
  styleUrl: './customize-row.css',
  template: `
    <div class="nt-setting__text">
      <span
        ><app-chip [tone]="color()">{{ label().name }}</app-chip></span
      >
    </div>
    <div class="nt-setting__control">
      <app-color-swatches
        [label]="colorLabel()"
        [disabled]="!store.editable()"
        [options]="colorOptions()"
        [value]="color()"
        (picked)="setColor($event)"
      />
    </div>
  `,
})
export class LabelRow {
  readonly label = input.required<LinearLabel>();

  protected readonly store = inject(BlockStyleStore);
  private readonly language = inject(LanguageService);

  protected readonly color = computed(() => labelColor(this.store.settings(), this.label().id));
  protected readonly colorLabel = computed(() =>
    interpolate(this.language.t('customize.labelColor'), { label: this.label().name }),
  );
  protected readonly colorOptions = computed(() =>
    colorChoices(labelColorBlocker, (key) => this.language.t(key)),
  );

  protected setColor(color: BlockColor): void {
    if (isLabelColor(color)) this.store.setLabelColor(this.label().id, color);
  }
}
