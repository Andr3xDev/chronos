import { Injectable, signal } from '@angular/core';
import { EventLink } from '../events/event.model';
import { linkKey } from '../../linear/link-key';

const NO_KEYS: ReadonlySet<string> = new Set();

/** Which `linkKey`s the pointer is over, shared so the panel and the grid mark each other. */
@Injectable({ providedIn: 'root' })
export class CalendarHighlight {
  private readonly hovered = signal<ReadonlySet<string>>(NO_KEYS);
  readonly hoveredKeys = this.hovered.asReadonly();

  hover(keys: readonly string[]): void {
    this.hovered.set(new Set(keys));
  }

  unhover(): void {
    this.hovered.set(NO_KEYS);
  }
}

/** A block is highlighted while the pointer is over an item it links. */
export const isBlockHighlighted = (
  links: readonly EventLink[],
  hoveredKeys: ReadonlySet<string>,
): boolean => links.some((link) => hoveredKeys.has(linkKey(link)));
