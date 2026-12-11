import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { tap } from 'rxjs';
import { LinearApi } from './linear-api';
import { LinearItem, LinearItemsResponse } from './linear-item.model';

export type LinearItemsStatus = 'IDLE' | 'LOADING' | 'READY' | 'DISCONNECTED' | 'ERROR';

const NO_ITEMS: readonly LinearItem[] = [];

/**
 * The open Linear items, shared by the panel and by any feature that needs them with the panel
 * closed; every consumer calls `fetch()` and the API cache keeps repeated calls cheap.
 *
 * `hasLoaded` is the settled flag for other consumers (`EventLinks`). It turns true after
 * the first success and stays true through later fetches, failures and polls; only a 409 (Linear
 * not connected) resets it. A fetch started from outside the panel must not flip it back, so never
 * derive "loaded" from `status` or from a resource `isLoading`: both go back to loading on a retry.
 */
@Injectable({ providedIn: 'root' })
export class LinearItems {
  private readonly api = inject(LinearApi);

  private readonly started = signal(false);
  private readonly lastGood = signal<LinearItemsResponse | undefined>(undefined);
  private readonly notConnected = signal(false);
  private bypassNext = false;
  private refreshQueued = false;

  /**
   * `params` flips once on the first `fetch()` and never changes again: a changed params value
   * would drop the resource back to `loading` and empty the list. Every later fetch is `reload()`,
   * which keeps the value while it reloads.
   */
  private readonly resource = rxResource({
    params: () => this.started() || undefined,
    stream: () =>
      this.api.items(this.takeBypass()).pipe(
        tap({
          next: (response) => {
            this.notConnected.set(false);
            this.lastGood.set(response);
          },
          error: (error: unknown) => {
            const isNotConnected =
              error instanceof HttpErrorResponse && error.status === HttpStatusCode.Conflict;
            this.notConnected.set(isNotConnected);
            if (isNotConnected) this.lastGood.set(undefined);
          },
        }),
      ),
  });

  constructor() {
    effect(() => {
      if (this.resource.isLoading() || !this.refreshQueued) return;
      untracked(() => {
        this.refreshQueued = false;
        this.refresh();
      });
    });
  }

  readonly hasLoaded = computed(() => this.lastGood() !== undefined);
  /** The last good list, so it survives a failed refetch. */
  readonly items = computed(() => this.lastGood()?.items ?? NO_ITEMS);
  readonly truncated = computed(() => this.lastGood()?.truncated ?? false);
  /** The last refetch failed but an earlier list is still shown. */
  readonly refetchFailed = computed(
    () => this.resource.status() === 'error' && this.lastGood() !== undefined,
  );
  readonly status = computed<LinearItemsStatus>(() => {
    if (!this.started()) return 'IDLE';
    if (this.lastGood()) return 'READY';
    switch (this.resource.status()) {
      case 'error':
        return this.notConnected() ? 'DISCONNECTED' : 'ERROR';
      case 'resolved':
      case 'local':
        return 'READY';
      default:
        return 'LOADING';
    }
  });

  /** Returns whether a request was started; `reload()` does nothing while the resource is idle or loading. */
  fetch(): boolean {
    if (!this.started()) {
      this.started.set(true);
      return true;
    }
    return this.resource.reload();
  }

  /** Like `fetch()`, but asks the API to skip its cache; during a load it runs once that load ends. */
  refresh(): void {
    this.bypassNext = true;
    if (this.fetch()) return;
    this.bypassNext = false;
    this.refreshQueued = this.resource.isLoading();
  }

  private takeBypass(): boolean {
    const bypass = this.bypassNext;
    this.bypassNext = false;
    return bypass;
  }
}
