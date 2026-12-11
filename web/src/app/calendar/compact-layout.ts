import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/** Below this width a docked Linear panel would squeeze the day columns to a sliver. */
const COMPACT_QUERY = '(max-width: 1100px)';

/** Whether the window is too narrow to dock the Linear panel beside the grid. */
@Injectable({ providedIn: 'root' })
export class CompactLayout {
  private readonly query = inject(DOCUMENT).defaultView?.matchMedia?.(COMPACT_QUERY);
  private readonly compactState = signal(this.query?.matches ?? false);
  readonly compact = this.compactState.asReadonly();

  constructor() {
    const onChange = (event: MediaQueryListEvent) => this.compactState.set(event.matches);
    this.query?.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => this.query?.removeEventListener('change', onChange));
  }
}
