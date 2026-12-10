import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { interpolate } from '../../i18n/interpolate';
import { LanguageService } from '../../i18n/language.service';
import { LinearStatusIcon } from '../../linear/panel/linear-status-icon';
import { Button } from '../../ui/button/button';
import { Icon, IconName } from '../../ui/icon/icon';
import { IconButton } from '../../ui/icon-button/icon-button';
import { Skeleton } from '../../ui/skeleton/skeleton';
import { LinkRow } from './link-rows';

/** One linked Linear item in the popover. Presentational: the section owns the data. */
@Component({
  selector: 'app-link-row',
  imports: [Button, Icon, IconButton, LinearStatusIcon, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './link-row.css',
  template: `
    <span class="kind" aria-hidden="true"><app-icon [name]="kindIcon()" /></span>
    @if (row().state !== 'UNAVAILABLE') {
      <span class="nt-sr">{{ kindLabel() }}: </span>
    }
    @switch (row().state) {
      @case ('FOUND') {
        @if (row().item; as item) {
          <span class="title">{{ item.title }}</span>
          <app-linear-status-icon [category]="item.statusCategory" [name]="item.statusName" />
          <a
            app-icon-button
            variant="ghost"
            size="sm"
            icon="external-link"
            target="_blank"
            rel="noopener noreferrer"
            [href]="item.url"
            [label]="openLabel()"
          ></a>
        }
      }
      @case ('LOADING') {
        <span class="loading" aria-busy="true">
          <span class="nt-sr">{{ language.t('linear.loading') }}</span>
          <app-skeleton />
        </span>
      }
      @case ('ERROR') {
        <span class="message">{{ language.t('links.lookupFailed') }}</span>
        <button app-button size="sm" (click)="retry.emit()">
          {{ language.t('linear.retry') }}
        </button>
      }
      @case ('UNAVAILABLE') {
        <span class="message">{{ unavailableText() }}</span>
      }
    }
    <button
      app-icon-button
      variant="ghost"
      size="sm"
      icon="unlink"
      [label]="removeLabel()"
      (click)="remove.emit()"
    ></button>
  `,
})
export class LinkRowView {
  readonly row = input.required<LinkRow>();
  readonly remove = output<void>();
  readonly retry = output<void>();

  protected readonly language = inject(LanguageService);

  protected readonly kindIcon = computed<IconName>(() => {
    const kind = this.row().link.kind;
    return kind === 'ISSUE' ? 'issue' : kind === 'PROJECT' ? 'project' : 'initiative';
  });
  protected readonly kindLabel = computed(() =>
    this.language.t(`linear.kind.${this.row().link.kind}`),
  );
  protected readonly unavailableText = computed(() =>
    interpolate(this.language.t('links.unavailable'), { kind: this.kindLabel() }),
  );
  protected readonly openLabel = computed(() =>
    interpolate(this.language.t('links.open'), { title: this.row().item?.title ?? '' }),
  );
  protected readonly removeLabel = computed(() => {
    const item = this.row().item;
    return item
      ? interpolate(this.language.t('links.remove'), { title: item.title })
      : interpolate(this.language.t('links.removeUnavailable'), {
          kind: this.kindLabel().toLowerCase(),
        });
  });
}
