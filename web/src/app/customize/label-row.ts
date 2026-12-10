import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BlockStyleStore } from '../block-style/block-style-store';
import { LabelColor } from '../block-style/block-style.model';
import { labelColor, labelColorOptions } from '../block-style/color-rules';
import { interpolate } from '../i18n/interpolate';
import { LanguageService } from '../i18n/language.service';
import { LinearLabel } from '../linear/linear-item.model';
import { Chip } from '../ui/chip/chip';
import { MenuButton } from '../ui/menu-button/menu-button';
import { uniqueId } from '../ui/unique-id';
import { colorMenuOptions } from './color-menu-options';

/** One Linear label with the color it shows in the panel. */
@Component({
  selector: 'app-label-row',
  imports: [Chip, MenuButton],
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
      <span class="nt-sr" [id]="colorLabelId">{{ colorLabel() }}</span>
      <app-menu-button
        variant="value"
        mode="choice"
        [label]="colorLabel()"
        [heading]="colorLabel()"
        [describedBy]="colorLabelId"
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

  protected readonly colorLabelId = uniqueId('label-color');
  protected readonly color = computed(() => labelColor(this.store.settings(), this.label().id));
  protected readonly colorLabel = computed(() =>
    interpolate(this.language.t('customize.labelColor'), { label: this.label().name }),
  );
  protected readonly colorOptions = computed(() =>
    colorMenuOptions(labelColorOptions(), (key) => this.language.t(key)),
  );

  protected setColor(color: LabelColor): void {
    this.store.setLabelColor(this.label().id, color);
  }
}
