import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LanguageService } from '../i18n/language.service';
import { LinearApi } from '../linear/linear-api';
import { Button } from '../ui/button/button';
import { Skeleton } from '../ui/skeleton/skeleton';
import { LabelRow } from './label-row';
import { labelsState } from './labels-state';

const SKELETON_ROWS = [0, 1, 2];

/** The labels of the open Linear items. Its state comes from the labels request alone. */
@Component({
  selector: 'app-labels-section',
  imports: [Button, LabelRow, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './labels-section.css',
  template: `
    <h3>{{ language.t('customize.labels') }}</h3>
    @switch (state()) {
      @case ('LOADING') {
        <div aria-busy="true" [attr.aria-label]="language.t('customize.labels.loading')">
          @for (row of skeletonRows; track row) {
            <app-skeleton class="skeleton" />
          }
        </div>
      }
      @case ('NOT_CONNECTED') {
        <p>{{ language.t('customize.labels.notConnected') }}</p>
      }
      @case ('ERROR') {
        <p class="error">
          <span>{{ language.t('customize.labels.error') }}</span>
          <button app-button size="sm" type="button" (click)="labels.reload()">
            {{ language.t('linear.retry') }}
          </button>
        </p>
      }
      @case ('EMPTY') {
        <p>{{ language.t('customize.labels.empty') }}</p>
      }
      @default {
        @for (label of labels.value(); track label.id) {
          <app-label-row [label]="label" />
        }
      }
    }
  `,
})
export class LabelsSection {
  protected readonly language = inject(LanguageService);
  private readonly api = inject(LinearApi);
  protected readonly labels = rxResource({ stream: () => this.api.labels() });
  protected readonly skeletonRows = SKELETON_ROWS;

  protected readonly state = computed(() =>
    // `value()` throws while the resource is in error, which left the skeleton on screen.
    labelsState(
      this.labels.isLoading(),
      this.labels.error(),
      this.labels.hasValue() ? this.labels.value() : undefined,
    ),
  );
}
