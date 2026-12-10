import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { EventLink } from '../events/event.model';
import { linkKey } from '../../linear/link-key';

const NO_KEYS: ReadonlySet<string> = new Set();
const FLASH_DURATION_MS = 1600;
/** A block that never renders (the user navigated away) must not flash much later. */
const FLASH_PENDING_MAX_MS = 10_000;

/**
 * Which `linkKey`s the pointer is over, shared so the panel and the grid mark each other, and the
 * event a booking just created, which flashes from the first render of its block.
 */
@Injectable({ providedIn: 'root' })
export class CalendarHighlight {
  private readonly hovered = signal<ReadonlySet<string>>(NO_KEYS);
  private readonly pending = signal<string | null>(null);
  private readonly flashed = signal<string | null>(null);
  private pendingTimer?: ReturnType<typeof setTimeout>;
  private flashTimer?: ReturnType<typeof setTimeout>;

  readonly hoveredKeys = this.hovered.asReadonly();
  readonly pendingFlashId = this.pending.asReadonly();
  readonly flashedEventId = this.flashed.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.pendingTimer);
      clearTimeout(this.flashTimer);
    });
  }

  hover(keys: readonly string[]): void {
    this.hovered.set(new Set(keys));
  }

  unhover(): void {
    this.hovered.set(NO_KEYS);
  }

  /** Only records the request: the block starts the flash when it renders (`flashStarted`). */
  flash(id: string): void {
    clearTimeout(this.pendingTimer);
    clearTimeout(this.flashTimer);
    this.flashed.set(null);
    this.pending.set(id);
    this.pendingTimer = setTimeout(() => this.pending.set(null), FLASH_PENDING_MAX_MS);
  }

  flashStarted(id: string): void {
    if (this.pending() !== id) return;
    clearTimeout(this.pendingTimer);
    this.pending.set(null);
    this.flashed.set(id);
    this.flashTimer = setTimeout(() => this.flashed.set(null), FLASH_DURATION_MS);
  }
}

/** A block is highlighted while the pointer is over an item it links. */
export const isBlockHighlighted = (
  links: readonly EventLink[],
  hoveredKeys: ReadonlySet<string>,
): boolean => links.some((link) => hoveredKeys.has(linkKey(link)));
