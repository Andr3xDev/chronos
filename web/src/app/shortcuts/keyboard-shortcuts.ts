import { Injectable, inject } from '@angular/core';
import { describeKeyTarget, shouldHandleKey } from './key-guard';
import { ShortcutId, matchShortcut } from './key-map';
import { ShortcutHelp } from './shortcut-help';

export interface ShortcutRegistration {
  readonly handlers: Partial<Record<ShortcutId, () => void>>;
  /** A popover or dialog of the page owns the keyboard. */
  readonly isBlocked: () => boolean;
}

/** The one key path of the app: the root component forwards every `keydown` to `handle`. */
@Injectable({ providedIn: 'root' })
export class KeyboardShortcuts {
  private readonly help = inject(ShortcutHelp);
  private registration: ShortcutRegistration | null = null;

  /** Registers the calendar page's handlers; call the returned function when the page goes away. */
  register(registration: ShortcutRegistration): () => void {
    this.registration = registration;
    return () => {
      if (this.registration === registration) this.registration = null;
    };
  }

  handle(event: KeyboardEvent): void {
    const binding = matchShortcut(event.key);
    if (!binding) return;
    const allowed = shouldHandleKey({
      key: event.key,
      ctrl: event.ctrlKey,
      meta: event.metaKey,
      alt: event.altKey,
      defaultPrevented: event.defaultPrevented,
      composing: event.isComposing,
      blocked: this.help.isOpen() || (this.registration?.isBlocked() ?? false),
      ...describeKeyTarget(event),
    });
    if (!allowed) return;
    const run =
      binding.scope === 'GLOBAL' ? () => this.help.open() : this.registration?.handlers[binding.id];
    if (!run) return;
    event.preventDefault();
    run();
  }
}
