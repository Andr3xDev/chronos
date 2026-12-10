import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LanguageService } from '../i18n/language.service';
import { LinearApi } from '../linear/linear-api';
import { Button } from '../ui/button/button';
import { Card } from '../ui/card/card';
import { Chip } from '../ui/chip/chip';

@Component({
  selector: 'app-linear-card',
  imports: [Button, Card, Chip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './linear-card.css',
  template: `
    <app-card [heading]="language.t('settings.linear')">
      <div #status class="status" role="status" tabindex="-1">
        @if (connection.error()) {
          <span>{{ language.t('settings.linear.error') }}</span>
          <button app-button size="sm" type="button" (click)="retry()">
            {{ language.t('linear.retry') }}
          </button>
        } @else if (connection.isLoading()) {
          <span class="nt-spinner" aria-hidden="true"></span>
          <span>{{ language.t('settings.linear.checking') }}</span>
        } @else {
          @switch (connection.value()?.status) {
            @case ('CONNECTED') {
              <app-chip tone="success">{{ language.t('settings.linear.connected') }}</app-chip>
            }
            @case ('INVALID') {
              <span class="invalid">{{ language.t('settings.linear.invalid') }}</span>
            }
            @case ('EMPTY') {
              <span>{{ language.t('settings.linear.empty') }}</span>
            }
          }
        }
      </div>
    </app-card>
  `,
})
export class LinearCard {
  protected readonly language = inject(LanguageService);
  private readonly api = inject(LinearApi);
  protected readonly connection = rxResource({ stream: () => this.api.connection() });
  private readonly status = viewChild.required<ElementRef<HTMLElement>>('status');

  protected retry(): void {
    this.connection.reload();
    this.status().nativeElement.focus();
  }
}
