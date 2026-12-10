import { Injectable, signal } from '@angular/core';

/** Opening it never dismisses a toast, so a pending Undo survives it. */
@Injectable({ providedIn: 'root' })
export class ShortcutHelp {
  private readonly openState = signal(false);

  readonly isOpen = this.openState.asReadonly();

  open(): void {
    this.openState.set(true);
  }

  close(): void {
    this.openState.set(false);
  }
}
