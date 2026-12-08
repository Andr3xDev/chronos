import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
} from '@angular/core';
import { IconButton } from '../icon-button/icon-button';
import { Icon, IconName } from '../icon/icon';
import { StateTone } from '../tone';
import { ToastService } from './toast.service';

const TONE_ICON: Partial<Record<StateTone, IconName>> = {
  success: 'check',
  info: 'info',
  warning: 'warning',
  danger: 'error',
};

/**
 * Where the toast of `ToastService` shows: mount it once at the app root. Screen readers hear each
 * toast through the CDK live announcer, so the region itself is not a live region.
 */
@Component({
  selector: 'app-toast-region',
  imports: [Icon, IconButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nt-toast-region', role: 'region', '[attr.aria-label]': 'label()' },
  template: `
    @for (toast of showing(); track toast.id) {
      <div>
        <div
          class="nt-toast"
          [class]="'nt-toast--' + toast.tone"
          (mouseenter)="toasts.hold('pointer', true)"
          (mouseleave)="toasts.hold('pointer', false)"
          (focusin)="holdFocus($event)"
          (focusout)="toasts.hold('focus', false)"
        >
          @if (iconOf(toast.tone); as icon) {
            <span class="nt-toast__icon"><app-icon [name]="icon" /></span>
          }
          <span class="nt-toast__text">
            <span class="nt-toast__title">{{ toast.title }}</span>
            @if (toast.description) {
              <span class="nt-toast__desc">{{ toast.description }}</span>
            }
          </span>
          @if (toast.action; as action) {
            <button type="button" class="nt-toast__action" (click)="runAction()">
              {{ action.label }}
            </button>
          }
          <button
            app-icon-button
            variant="ghost"
            size="sm"
            icon="close"
            class="nt-toast__close"
            [tooltip]="false"
            [label]="dismissLabel()"
            (click)="dismiss()"
          ></button>
        </div>
      </div>
    }
  `,
})
export class ToastRegion {
  /** The accessible name of the region. */
  readonly label = input.required<string>();
  /** The accessible name of the close button. */
  readonly dismissLabel = input.required<string>();

  protected readonly toasts = inject(ToastService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private focusBeforeToast: Element | null = null;

  constructor() {
    this.toasts.markRegionReady();
  }

  protected readonly showing = computed(() => {
    const toast = this.toasts.current();
    return toast ? [toast] : [];
  });

  protected iconOf(tone: StateTone): IconName | undefined {
    return TONE_ICON[tone];
  }

  protected holdFocus(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node && this.element.contains(event.relatedTarget))) {
      this.focusBeforeToast = event.relatedTarget as Element | null;
    }
    this.toasts.hold('focus', true);
  }

  protected runAction(): void {
    this.returnFocus(() => this.toasts.runAction());
  }

  protected dismiss(): void {
    this.returnFocus(() => this.toasts.dismiss());
  }

  /** A toast closed from the keyboard hands focus back to where it came from. */
  private returnFocus(close: () => void): void {
    const hadFocus = this.element.contains(this.document.activeElement);
    close();
    if (hadFocus) (this.focusBeforeToast as HTMLElement | null)?.focus?.();
  }
}
