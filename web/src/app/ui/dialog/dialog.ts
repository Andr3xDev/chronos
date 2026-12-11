import { Dialog as CdkDialog, DialogRef } from '@angular/cdk/dialog';
import { OverlayContainer } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  untracked,
  viewChild,
} from '@angular/core';
import { isTopmostOverlay } from '../overlay-stack';
import { OVERLAYS_BY_Z_INDEX } from '../popover';
import { uniqueId } from '../unique-id';

/**
 * A centered confirmation, open while `open` is true. The CDK dialog gives the modal behavior:
 * the scrim, focus moved in and returned, Tab kept inside, Escape and a click on the scrim
 * closing it, the page behind not scrolling, and only the topmost layer answering Escape.
 *
 * Actions go in the footer: put `slot="actions"` on each button, Cancel first.
 *
 * ```html
 * <app-dialog [(open)]="confirming" heading="Delete the event?" alert>
 *   <button app-button slot="actions" (click)="confirming.set(false)">Cancel</button>
 *   <button app-button slot="actions" variant="danger" (click)="remove()">Delete event</button>
 * </app-dialog>
 * ```
 */
@Component({
  selector: 'app-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The CDK dialog reads the overlay default from the injector that creates it, so it is provided here too.
  providers: [CdkDialog, OVERLAYS_BY_Z_INDEX],
  template: `
    <ng-template #panel>
      <div class="nt-dialog" [class.nt-dialog--lg]="size() === 'lg'">
        <h2 class="nt-dialog__title" [id]="titleId">{{ heading() }}</h2>
        @if (description()) {
          <p class="nt-dialog__desc" [id]="descriptionId">{{ description() }}</p>
        }
        <div class="nt-dialog__body"><ng-content /></div>
        <div class="nt-dialog__foot"><ng-content select="[slot=actions]" /></div>
      </div>
    </ng-template>
  `,
})
export class Dialog {
  readonly open = model(false);
  /** A question with the name of the element: "Delete the event Trip?". */
  readonly heading = input.required<string>();
  /** What happens next. */
  readonly description = input<string>();
  /** Confirms something destructive or irreversible: screen readers announce it at once. */
  readonly alert = input(false, { transform: booleanAttribute });
  /** `lg` for a confirmation that carries a field. */
  readonly size = input<'md' | 'lg'>('md');

  private readonly dialogs = inject(CdkDialog);
  private readonly overlayContainer = inject(OverlayContainer);
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel');
  private ref?: DialogRef;

  protected readonly titleId = uniqueId('dialog-title');
  protected readonly descriptionId = uniqueId('dialog-description');

  constructor() {
    effect(() => {
      if (this.open()) untracked(() => this.show());
      else this.ref?.close();
    });
    inject(DestroyRef).onDestroy(() => this.ref?.close());
  }

  private show(): void {
    if (this.ref) return;
    const ref = this.dialogs.open(this.panel(), {
      role: this.alert() ? 'alertdialog' : 'dialog',
      ariaModal: true,
      ariaLabelledBy: this.titleId,
      ariaDescribedBy: this.description() ? this.descriptionId : null,
      hasBackdrop: true,
      backdropClass: ['nt-scrim', 'nt-scrim--dialog'],
      panelClass: 'app-layer--dialog',
      disableAnimations: true,
    });
    // Angular Aria's menu trigger and combobox stop every Escape that reaches them, open or not,
    // so it never bubbles up to the CDK's own handler: catch it on the way down instead.
    ref.overlayRef.overlayElement.addEventListener(
      'keydown',
      (event) => {
        if (
          event.key === 'Escape' &&
          isTopmostOverlay(
            this.overlayContainer.getContainerElement(),
            ref.overlayRef.overlayElement,
          )
        ) {
          // Marks the key as handled so the page's Esc handler leaves its own layers alone.
          event.preventDefault();
          ref.close();
        }
      },
      true,
    );
    ref.closed.subscribe(() => {
      this.ref = undefined;
      this.open.set(false);
    });
    this.ref = ref;
  }
}
