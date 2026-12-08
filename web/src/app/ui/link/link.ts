import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  effect,
  inject,
  input,
} from '@angular/core';

@Component({
  selector: 'a[app-link]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nt-link',
    '[class.nt-link--standalone]': 'standalone()',
  },
  template: `
    <ng-content />
    @if (newTabLabel(); as label) {
      <span class="nt-sr"> {{ label }}</span>
    }
  `,
})
export class Link {
  /** Drops the underline for a link that sits alone ("see all"). Inside running text keep it. */
  readonly standalone = input(false, { transform: booleanAttribute });
  /**
   * Opens the link in a new tab and tells screen readers so. Setting it is what makes the link
   * external, so an external link cannot go without the announcement.
   */
  readonly newTabLabel = input<string>();

  constructor() {
    const link = inject<ElementRef<HTMLAnchorElement>>(ElementRef).nativeElement;
    // Set imperatively: a host binding would also strip a `target` or `rel` the consumer sets.
    effect(() => {
      if (!this.newTabLabel()) return;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    });
  }
}
