import { InputModalityDetector } from '@angular/cdk/a11y';
import {
  CdkConnectedOverlayConfig,
  ConnectedPosition,
  OVERLAY_DEFAULT_CONFIG,
  ScrollStrategyOptions,
} from '@angular/cdk/overlay';
import { inject } from '@angular/core';

/** Same as nuytek's `space-4` gap under the trigger and `space-8` margin to the viewport edge. */
const POPOVER_GAP = 4;
const VIEWPORT_MARGIN = 8;

const below = (align: 'start' | 'end'): ConnectedPosition => ({
  originX: align,
  originY: 'bottom',
  overlayX: align,
  overlayY: 'top',
  offsetY: POPOVER_GAP,
});
const above = (align: 'start' | 'end'): ConnectedPosition => ({
  originX: align,
  originY: 'top',
  overlayX: align,
  overlayY: 'bottom',
  offsetY: -POPOVER_GAP,
});

/**
 * By default the CDK puts overlays in the browser's native top layer, which ignores z-index, and
 * nuytek orders its layers by token. Components that open an overlay list this in their `providers`.
 */
export const OVERLAYS_BY_Z_INDEX = {
  provide: OVERLAY_DEFAULT_CONFIG,
  useValue: { usePopover: false },
};

/**
 * Placement of a popover (menu, list, calendar) as nuytek asks: under its trigger, flipped above or
 * to the other edge when its side lacks room, shrunk and scrolled instead of passing the viewport
 * edge. It closes once the popover itself, not its trigger, has scrolled out of view. Call it in an
 * injection context and bind the result to `[cdkConnectedOverlay]`.
 */
export function injectPopoverConfig(
  options: { align?: 'start' | 'end'; matchWidth?: boolean } = {},
): CdkConnectedOverlayConfig {
  const align = options.align ?? 'start';
  const otherAlign = align === 'start' ? 'end' : 'start';
  return {
    positions: [below(align), below(otherAlign), above(align), above(otherAlign)],
    matchWidth: options.matchWidth,
    viewportMargin: VIEWPORT_MARGIN,
    flexibleDimensions: true,
    scrollStrategy: inject(ScrollStrategyOptions).reposition({ autoClose: true }),
  };
}

/** The layer class `overlay.css` stacks under the dialogs. */
export const SIDE_POPOVER_LAYER = 'app-layer--side-popover';
const SIDE_POPOVER_GAP = 8;

const beside = (side: 'start' | 'end', edge: 'top' | 'bottom'): ConnectedPosition => ({
  originX: side === 'end' ? 'end' : 'start',
  originY: edge,
  overlayX: side === 'end' ? 'start' : 'end',
  overlayY: edge,
  offsetX: side === 'end' ? SIDE_POPOVER_GAP : -SIDE_POPOVER_GAP,
});

/**
 * Placement of a non-modal panel that belongs to an element (the event popover): beside it,
 * flipped to the other side or aligned to the bottom edge when it lacks room, then below or above
 * as the fallback. It follows its origin while a registered scrollable scrolls, never closes by
 * itself (`disableClose`: the owner decides) and is never pushed over its origin. Call it in an
 * injection context and bind the result to `[cdkConnectedOverlay]`.
 */
export function injectSidePopoverConfig(): CdkConnectedOverlayConfig {
  return {
    positions: [
      beside('end', 'top'),
      beside('start', 'top'),
      beside('end', 'bottom'),
      beside('start', 'bottom'),
      below('start'),
      above('start'),
    ],
    panelClass: SIDE_POPOVER_LAYER,
    disableClose: true,
    viewportMargin: VIEWPORT_MARGIN,
    flexibleDimensions: true,
    scrollStrategy: inject(ScrollStrategyOptions).reposition(),
  };
}

/**
 * Returns the function that puts focus back on a popover's trigger. Only a keyboard user is
 * scrolled to the trigger: a popover that closed because the page scrolled must not pull a
 * pointer or touch user back.
 */
export function injectTriggerFocus(): (trigger: HTMLElement) => void {
  const modality = inject(InputModalityDetector);
  return (trigger) => trigger.focus({ preventScroll: modality.mostRecentModality !== 'keyboard' });
}
