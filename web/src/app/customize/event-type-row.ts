import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { BlockStyleStore } from '../block-style/block-style-store';
import { BlockColor } from '../block-style/block-style.model';
import { typeColorOptions } from '../block-style/color-rules';
import { EventType } from '../calendar/events/event.model';
import { interpolate } from '../i18n/interpolate';
import { LanguageService } from '../i18n/language.service';
import { MenuButton } from '../ui/menu-button/menu-button';
import { TextField } from '../ui/text-field/text-field';
import { uniqueId } from '../ui/unique-id';
import { BlockPreview } from './block-preview';
import { colorMenuOptions } from './color-menu-options';

/** One fixed event type: a preview, its name and its color. */
@Component({
  selector: 'app-event-type-row',
  imports: [BlockPreview, MenuButton, TextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nt-setting' },
  styleUrl: './customize-row.css',
  template: `
    <app-block-preview [color]="store.typeColor(type())" [text]="store.typeName(type())" />
    <div class="nt-setting__text">
      <app-text-field
        [label]="nameLabel()"
        hideLabel
        [disabled]="!store.editable()"
        [value]="editing() ?? store.typeName(type())"
        (valueChange)="editing.set($event)"
        (touch)="commitName()"
      />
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
        [value]="store.typeColor(type())"
        (picked)="setColor($event)"
      />
    </div>
  `,
})
export class EventTypeRow {
  readonly type = input.required<EventType>();

  protected readonly store = inject(BlockStyleStore);
  private readonly language = inject(LanguageService);

  /** What the person has typed and not committed yet; `null` shows the stored name. */
  protected readonly editing = signal<string | null>(null);
  protected readonly colorLabelId = uniqueId('type-color');

  protected readonly nameLabel = computed(() =>
    interpolate(this.language.t('customize.typeName'), { type: this.store.typeName(this.type()) }),
  );
  protected readonly colorLabel = computed(() =>
    interpolate(this.language.t('customize.typeColor'), { type: this.store.typeName(this.type()) }),
  );
  protected readonly colorOptions = computed(() =>
    colorMenuOptions(typeColorOptions(this.store.settings(), this.type()), (key) =>
      this.language.t(key),
    ),
  );

  protected commitName(): void {
    const text = this.editing();
    if (text === null) return;
    this.editing.set(null);
    this.store.setTypeName(this.type(), text);
  }

  protected setColor(color: BlockColor): void {
    this.store.setTypeColor(this.type(), color);
  }
}
