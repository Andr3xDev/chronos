import { DOCUMENT, DestroyRef, Injectable, inject, signal } from '@angular/core';

const TICK_MS = 60_000;

/**
 * The current time, refreshed once a minute and when a hidden tab becomes visible (background
 * tabs throttle timers, so a returning tab would show a stale now-line).
 */
@Injectable({ providedIn: 'root' })
export class Clock {
  private readonly document = inject(DOCUMENT);
  private readonly nowState = signal(new Date());

  readonly now = this.nowState.asReadonly();

  constructor() {
    const refresh = () => this.nowState.set(new Date());
    const onVisibilityChange = () => {
      if (this.document.visibilityState === 'visible') refresh();
    };
    const timer = setInterval(refresh, TICK_MS);
    this.document.addEventListener('visibilitychange', onVisibilityChange);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      this.document.removeEventListener('visibilitychange', onVisibilityChange);
    });
  }
}
