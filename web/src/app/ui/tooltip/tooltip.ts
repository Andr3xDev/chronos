import { AriaDescriber } from '@angular/cdk/a11y';
import {
  ConnectedPosition,
  Overlay,
  OverlayRef,
  OriginConnectionPosition,
  OverlayConnectionPosition,
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  DestroyRef,
  Directive,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  effect,
  inject,
  input,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Keycap } from '../keycap/keycap';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

/** Same as nuytek's `space-8`: the gap to the trigger and the margin kept to the viewport edge. */
const TOOLTIP_GAP = 8;
/** nuytek waits `duration-base` before a hover tooltip appears, so passing the pointer over a control stays quiet. */
const HOVER_DELAY_MS = 160;

const SIDES: Record<TooltipPlacement, [OriginConnectionPosition, OverlayConnectionPosition]> = {
  top: [
    { originX: 'center', originY: 'top' },
    { overlayX: 'center', overlayY: 'bottom' },
  ],
  bottom: [
    { originX: 'center', originY: 'bottom' },
    { overlayX: 'center', overlayY: 'top' },
  ],
  left: [
    { originX: 'start', originY: 'center' },
    { overlayX: 'end', overlayY: 'center' },
  ],
  right: [
    { originX: 'end', originY: 'center' },
    { overlayX: 'start', overlayY: 'center' },
  ],
};
const OPPOSITE: Record<TooltipPlacement, TooltipPlacement> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};
const OFFSET: Record<TooltipPlacement, Pick<ConnectedPosition, 'offsetX' | 'offsetY'>> = {
  top: { offsetY: -TOOLTIP_GAP },
  bottom: { offsetY: TOOLTIP_GAP },
  left: { offsetX: -TOOLTIP_GAP },
  right: { offsetX: TOOLTIP_GAP },
};

const connectedPosition = (placement: TooltipPlacement): ConnectedPosition => {
  const [origin, overlay] = SIDES[placement];
  return { ...origin, ...overlay, ...OFFSET[placement] };
};

@Component({
  selector: 'app-tooltip-bubble',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Keycap],
  host: { class: 'nt-tip nt-tip--open' },
  styleUrl: './tooltip.css',
  template: `<span class="nt-tip__bubble" aria-hidden="true"
    >{{ text() }}
    @if (shortcut(); as key) {
      <kbd app-keycap>{{ key }}</kbd>
    }
  </span>`,
})
export class TooltipBubble {
  readonly text = input.required<string>();
  readonly shortcut = input<string>();
}

/**
 * The system tooltip: shows on hover and on keyboard focus, hides on Escape, blur, leave or scroll.
 * It flips to the opposite side when its own does not fit and stays inside the viewport.
 * Its text is also the trigger's description unless it only repeats the trigger's `aria-label`.
 */
@Directive({
  selector: '[appTooltip]',
  host: {
    '(mouseenter)': 'showAfterDelay()',
    '(mouseleave)': 'hide()',
    '(focus)': 'showOnKeyboardFocus($event)',
    '(blur)': 'hide()',
  },
})
export class Tooltip {
  readonly text = input.required<string>({ alias: 'appTooltip' });
  /** The preferred side. */
  readonly placement = input<TooltipPlacement>('top', { alias: 'appTooltipPlacement' });
  /** The key that does the same, shown as a keycap after the text. */
  readonly shortcut = input<string>(undefined, { alias: 'appTooltipShortcut' });
  /** The same key as an `aria-keyshortcuts` key name, which the keycap glyph is not. */
  readonly keyShortcuts = input<string>(undefined, { alias: 'appTooltipKeyShortcuts' });
  /** Off where visible text already names the control. */
  readonly enabled = input(true, { alias: 'appTooltipEnabled', transform: booleanAttribute });

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly overlay = inject(Overlay);
  private readonly describer = inject(AriaDescriber);
  private readonly destroyRef = inject(DestroyRef);
  private overlayRef?: OverlayRef;
  private bubble?: ComponentRef<TooltipBubble>;
  private delayTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.hide();
      this.overlayRef?.dispose();
    });

    effect(() => {
      const text = this.text();
      const shortcut = this.shortcut();
      if (this.overlayRef?.hasAttached()) {
        this.bubble?.setInput('text', text);
        this.bubble?.setInput('shortcut', shortcut);
      }
    });

    afterRenderEffect({
      write: (onCleanup) => {
        const text = this.text();
        const name = this.element.getAttribute('aria-label') ?? this.element.textContent?.trim();
        if (!this.enabled() || text === name) return;
        this.describer.describe(this.element, text);
        onCleanup(() => this.describer.removeDescription(this.element, text));
      },
    });

    afterRenderEffect({
      write: (onCleanup) => {
        const keyShortcuts = this.keyShortcuts();
        if (!this.enabled() || !keyShortcuts) return;
        this.element.setAttribute('aria-keyshortcuts', keyShortcuts);
        onCleanup(() => this.element.removeAttribute('aria-keyshortcuts'));
      },
    });
  }

  protected showAfterDelay(): void {
    if (this.overlayRef?.hasAttached()) return;
    clearTimeout(this.delayTimer);
    this.delayTimer = setTimeout(() => this.show(), HOVER_DELAY_MS);
  }

  /**
   * Focus handed back by an overlay (a menu or a dialog closing) is not a request for help,
   * and pointer focus on a button needs no tooltip on top of the hover one.
   */
  protected showOnKeyboardFocus(event: FocusEvent): void {
    const handedBack =
      event.relatedTarget instanceof Element &&
      !!event.relatedTarget.closest('.cdk-overlay-container');
    if (!handedBack && this.element.matches(':focus-visible')) this.show();
  }

  protected hide(): void {
    clearTimeout(this.delayTimer);
    this.overlayRef?.detach();
  }

  private show(): void {
    if (!this.enabled() || this.element.getAttribute('aria-expanded') === 'true') return;
    if (this.overlayRef?.hasAttached()) return;
    // Built per show: the placement is fixed when an overlay is created, and it may have changed since.
    this.overlayRef?.dispose();
    this.overlayRef = this.createOverlay();
    this.bubble = this.overlayRef.attach(new ComponentPortal(TooltipBubble));
    this.bubble.setInput('text', this.text());
    this.bubble.setInput('shortcut', this.shortcut());
  }

  private createOverlay(): OverlayRef {
    const placement = this.placement();
    const overlayRef = this.overlay.create({
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(this.element)
        .withPositions([connectedPosition(placement), connectedPosition(OPPOSITE[placement])])
        .withViewportMargin(TOOLTIP_GAP)
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.close(),
      panelClass: 'app-layer--tooltip',
      disableAnimations: true,
      usePopover: false,
    });
    overlayRef
      .keydownEvents()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (event.key === 'Escape') this.hide();
      });
    return overlayRef;
  }
}
