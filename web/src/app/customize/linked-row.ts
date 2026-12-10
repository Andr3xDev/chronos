import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BlockStyleStore } from '../block-style/block-style-store';
import { BlockColor } from '../block-style/block-style.model';
import { linkedColorOptions } from '../block-style/color-rules';
import { LanguageService } from '../i18n/language.service';
import { MenuButton } from '../ui/menu-button/menu-button';
import { uniqueId } from '../ui/unique-id';
import { BlockPreview } from './block-preview';
import { colorMenuOptions } from './color-menu-options';

/** The color of every block that has a Linear link, whatever its type. */
@Component({
  selector: 'app-linked-row',
  imports: [BlockPreview, MenuButton],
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
      <span class="nt-setting__label" [id]="labelId">{{
        language.t('customize.linkedBlocks')
      }}</span>
    </div>
    <div class="nt-setting__control">
      <app-menu-button
        variant="value"
        mode="choice"
        [label]="language.t('customize.linkedBlocks')"
        [heading]="language.t('customize.linkedBlocks')"
        [describedBy]="labelId"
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

  protected readonly labelId = uniqueId('linked-label');
  protected readonly colorOptions = computed(() =>
    colorMenuOptions(linkedColorOptions(this.store.settings()), (key) => this.language.t(key)),
  );

  protected setColor(color: BlockColor): void {
    this.store.setLinkedColor(color);
  }
}
