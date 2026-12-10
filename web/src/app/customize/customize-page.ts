import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BlockStyleStore } from '../block-style/block-style-store';
import { EventType } from '../calendar/events/event.model';
import { LanguageService } from '../i18n/language.service';
import { Button } from '../ui/button/button';
import { Card } from '../ui/card/card';
import { Notice } from '../ui/notice/notice';
import { PageHeader } from '../ui/page-header/page-header';
import { EventTypeRow } from './event-type-row';
import { LabelsSection } from './labels-section';
import { LinkedRow } from './linked-row';

const EVENT_TYPES: readonly EventType[] = ['EVENT', 'MEETING'];

@Component({
  selector: 'app-customize-page',
  imports: [Button, Card, EventTypeRow, LabelsSection, LinkedRow, Notice, PageHeader, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../shell/page-shell.css',
  template: `
    <app-page-header [heading]="language.t('common.customize')">
      <a
        app-button
        pageHeaderBack
        variant="ghost"
        size="sm"
        icon="chevron-left"
        routerLink="/settings"
      >
        {{ language.t('nav.settings') }}
      </a>
    </app-page-header>
    @if (store.status() === 'ERROR') {
      <app-notice tone="danger" role="alert" [heading]="language.t('customize.loadFailed')">
        <button noticeAction app-button size="sm" type="button" (click)="store.reload()">
          {{ language.t('linear.retry') }}
        </button>
      </app-notice>
    }
    <app-card [heading]="language.t('customize.eventTypes')">
      <div>
        @for (type of eventTypes; track type) {
          <app-event-type-row [type]="type" />
        }
      </div>
    </app-card>
    <app-card [heading]="language.t('settings.linear')">
      <div>
        <app-linked-row />
        <app-labels-section />
      </div>
    </app-card>
  `,
})
export class CustomizePage {
  protected readonly language = inject(LanguageService);
  protected readonly store = inject(BlockStyleStore);
  protected readonly eventTypes = EVENT_TYPES;
}
