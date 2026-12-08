import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './page-header.css',
  host: { class: 'nt-pagehead' },
  template: `
    <div class="nt-pagehead__text">
      <span class="nt-pagehead__back"><ng-content select="[pageHeaderBack]" /></span>
      <h1 class="nt-pagehead__title">{{ heading() }}</h1>
      @if (description()) {
        <p class="nt-pagehead__desc">{{ description() }}</p>
      }
    </div>
    <div class="nt-pagehead__actions"><ng-content select="[pageHeaderActions]" /></div>
  `,
})
export class PageHeader {
  /** The only h1 of the page. */
  readonly heading = input.required<string>();
  readonly description = input<string>();
}
