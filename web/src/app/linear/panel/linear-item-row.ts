import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BlockSettings } from '../../block-style/block-style.model';
import { labelColor } from '../../block-style/color-rules';
import { interpolate } from '../../i18n/interpolate';
import { LanguageService } from '../../i18n/language.service';
import { Chip } from '../../ui/chip/chip';
import { Icon, IconName } from '../../ui/icon/icon';
import { IsoDate } from '../../ui/date-picker/plain-date';
import { Tooltip } from '../../ui/tooltip/tooltip';
import { LinearItem, StatusCategory } from '../linear-item.model';
import { dueState, formatPoints, formatShortDate, labelSummary, showEffort } from './item-display';
import { LinearPriorityIcon } from './linear-priority-icon';

const STATUS_ICONS: Record<StatusCategory, IconName> = {
  BACKLOG: 'status-backlog',
  TODO: 'status-todo',
  IN_PROGRESS: 'status-progress',
  IN_REVIEW: 'status-review',
  DONE: 'status-done',
  // Canceled items never reach the client; the fallback only keeps the record total.
  CANCELED: 'status-backlog',
};

/** One open Linear item. Presentational on purpose: the row has no click action. */
@Component({
  selector: 'app-linear-item-row',
  imports: [Chip, Icon, LinearPriorityIcon, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './linear-item-row.css',
  template: `
    <div class="title-line">
      <span class="kind" [appTooltip]="kindLabel()" aria-hidden="true">
        <app-icon [name]="kindIcon()" />
      </span>
      <span class="nt-sr">{{ kindLabel() }}: </span>
      <span class="title">{{ item().title }}</span>
    </div>
    <div class="meta">
      <span class="signal" [appTooltip]="priorityLabel()">
        <span class="nt-sr">{{ priorityLabel() }}</span>
        <app-linear-priority-icon [priority]="item().priority" />
      </span>
      <span class="signal" [class]="statusClass()" [appTooltip]="item().statusName">
        <span class="nt-sr">{{ statusLabel() }}</span>
        <app-icon [name]="statusIcon()" size="sm" />
      </span>
      @if (effortText(); as effort) {
        <span>{{ effort }}</span>
      }
      @if (due(); as due) {
        <span class="due" [class.overdue]="due.overdue">
          @if (due.overdue) {
            <app-icon name="alert-circle" size="sm" />
          }
          <span class="nt-sr">{{ due.srText }}</span>
          <span aria-hidden="true">{{ due.text }}</span>
        </span>
      } @else {
        <span class="no-due">{{ language.t('linear.due.noDate') }}</span>
      }
      @if (labels().first; as first) {
        <span class="labels">
          <app-chip [tone]="firstLabelTone()">{{ first }}</app-chip>
          @if (labels().remaining > 0) {
            <span class="nt-sr">{{ allLabels() }}</span>
            <span [appTooltip]="allLabels()" aria-hidden="true">{{ moreLabels() }}</span>
          }
        </span>
      }
    </div>
  `,
})
export class LinearItemRow {
  readonly item = input.required<LinearItem>();
  /** The app-zone day, so the overdue state follows the clock without reloading the items. */
  readonly todayIso = input.required<IsoDate>();
  /** The saved label colors; the row only reads them. */
  readonly labelColors = input.required<BlockSettings['labelColors']>();

  protected readonly language = inject(LanguageService);

  protected readonly kindIcon = computed<IconName>(() => {
    const kind = this.item().link.kind;
    return kind === 'ISSUE' ? 'issue' : kind === 'PROJECT' ? 'project' : 'initiative';
  });
  protected readonly kindLabel = computed(() =>
    this.language.t(`linear.kind.${this.item().link.kind}`),
  );
  protected readonly priorityLabel = computed(() =>
    this.language.t(`linear.priority.${this.item().priority}`),
  );
  protected readonly statusLabel = computed(() =>
    interpolate(this.language.t('linear.status'), { name: this.item().statusName }),
  );
  protected readonly statusIcon = computed(() => STATUS_ICONS[this.item().statusCategory]);
  protected readonly statusClass = computed(() => `status-${this.item().statusCategory}`);
  protected readonly effortText = computed(() => {
    const estimate = this.item().estimate;
    return showEffort(estimate) ? formatPoints(estimate, this.language.language()) : null;
  });
  protected readonly due = computed(() => {
    const dueDate = this.item().dueDate;
    if (dueDate === null) return null;
    const overdue = dueState(dueDate, this.todayIso()) === 'OVERDUE';
    const text = formatShortDate(dueDate, this.todayIso(), this.language.language());
    const key = overdue ? 'linear.due.overdue' : 'linear.due.upcoming';
    return { overdue, text, srText: interpolate(this.language.t(key), { date: text }) };
  });
  protected readonly labels = computed(() => labelSummary(this.item().labels));
  protected readonly firstLabelTone = computed(() =>
    labelColor({ labelColors: this.labelColors() }, this.item().labels[0]?.id ?? ''),
  );
  protected readonly moreLabels = computed(() =>
    interpolate(this.language.t('linear.labels.more'), { count: this.labels().remaining }),
  );
  protected readonly allLabels = computed(() =>
    this.item()
      .labels.map((label) => label.name)
      .join(', '),
  );
}
