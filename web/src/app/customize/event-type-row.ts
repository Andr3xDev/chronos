import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { BlockStyleStore } from '../block-style/block-style-store';
import { BlockColor, MAX_TYPE_NAME_LENGTH } from '../block-style/block-style.model';
import { typeColorBlocker } from '../block-style/color-rules';
import { EventType } from '../calendar/events/event.model';
import { interpolate } from '../i18n/interpolate';
import { LanguageService } from '../i18n/language.service';
import { TextField } from '../ui/text-field/text-field';
import { BlockPreview } from './block-preview';
import { colorChoices } from './color-menu-options';
import { ColorSwatches } from './color-swatches';

/** One fixed event type: a preview, its name and its color. */
@Component({
  selector: 'app-event-type-row',
  imports: [BlockPreview, ColorSwatches, TextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nt-setting' },
  styleUrl: './customize-row.css',
  template: `
    <app-block-preview [color]="store.typeColor(type())" [text]="store.typeName(type())" />
    <div class="nt-setting__text">
      <app-text-field
        [label]="nameLabel()"
        hideLabel
        [maxlength]="maxNameLength"
        [disabled]="!store.editable()"
        [value]="editing() ?? store.typeName(type())"
        (valueChange)="editing.set($event)"
        (touch)="commitName()"
      />
    </div>
    <div class="nt-setting__control">
      <app-color-swatches
        [label]="colorLabel()"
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
  protected readonly maxNameLength = MAX_TYPE_NAME_LENGTH;
  private readonly language = inject(LanguageService);

  /** What the person has typed and not committed yet; `null` shows the stored name. */
  protected readonly editing = signal<string | null>(null);
  protected readonly nameLabel = computed(() =>
    interpolate(this.language.t('customize.typeName'), { type: this.store.typeName(this.type()) }),
  );
  protected readonly colorLabel = computed(() =>
    interpolate(this.language.t('customize.typeColor'), { type: this.store.typeName(this.type()) }),
  );
  protected readonly colorOptions = computed(() =>
    colorChoices(
      typeColorBlocker(this.store.settings(), this.type()),
      (key) => this.language.t(key),
      (type) => this.store.typeName(type),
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
