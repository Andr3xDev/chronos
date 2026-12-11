import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BlockStyleStore } from '../block-style/block-style-store';
import { BlockColor } from '../block-style/block-style.model';
import { linkedColorBlocker } from '../block-style/color-rules';
import { LanguageService } from '../i18n/language.service';
import { BlockPreview } from './block-preview';
import { colorChoices } from './color-menu-options';
import { ColorSwatches } from './color-swatches';

/** The color of every block that has a Linear link, whatever its type. */
@Component({
  selector: 'app-linked-row',
  imports: [BlockPreview, ColorSwatches],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nt-setting' },
  styleUrl: './customize-row.css',
  template: `
    <app-block-preview
      icon="link"
      [color]="store.linkedColor()"
      [text]="language.t('customize.linkedPreview')"
    />
    <div class="nt-setting__text">
      <span class="nt-setting__label">{{ language.t('customize.linkedBlocks') }}</span>
    </div>
    <div class="nt-setting__control">
      <app-color-swatches
        [label]="language.t('customize.linkedBlocks')"
        [disabled]="!store.editable()"
        [options]="colorOptions()"
        [value]="store.linkedColor()"
        (picked)="setColor($event)"
      />
    </div>
  `,
})
export class LinkedRow {
  protected readonly store = inject(BlockStyleStore);
  protected readonly language = inject(LanguageService);

  protected readonly colorOptions = computed(() =>
    colorChoices(
      linkedColorBlocker(this.store.settings()),
      (key) => this.language.t(key),
      (type) => this.store.typeName(type),
    ),
  );

  protected setColor(color: BlockColor): void {
    this.store.setLinkedColor(color);
  }
}
