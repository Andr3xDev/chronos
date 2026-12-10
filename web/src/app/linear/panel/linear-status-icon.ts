import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { interpolate } from '../../i18n/interpolate';
import { LanguageService } from '../../i18n/language.service';
import { Icon, IconName } from '../../ui/icon/icon';
import { Tooltip } from '../../ui/tooltip/tooltip';
import { StatusCategory } from '../linear-item.model';

const STATUS_ICONS: Record<StatusCategory, IconName> = {
  BACKLOG: 'status-backlog',
  TODO: 'status-todo',
  IN_PROGRESS: 'status-progress',
  IN_REVIEW: 'status-review',
  DONE: 'status-done',
  CANCELED: 'status-canceled',
};

/** The status of an item: icon, tooltip and hidden text, so color is never the only cue. */
@Component({
  selector: 'app-linear-status-icon',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './linear-status-icon.css',
  hostDirectives: [{ directive: Tooltip, inputs: ['appTooltip: name'] }],
  host: { '[class]': 'categoryClass()' },
  template: `
    <span class="nt-sr">{{ label() }}</span>
    <app-icon [name]="icon()" size="sm" />
  `,
})
export class LinearStatusIcon {
  readonly category = input.required<StatusCategory>();
  readonly name = input.required<string>();

  private readonly language = inject(LanguageService);

  protected readonly icon = computed(() => STATUS_ICONS[this.category()]);
  protected readonly categoryClass = computed(() => `status-${this.category()}`);
  protected readonly label = computed(() =>
    interpolate(this.language.t('linear.status'), { name: this.name() }),
  );
}
