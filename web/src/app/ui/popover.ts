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
 * nuytek orders its layers by token. Components that open an overlay list this in their `providers`
 * (providing it once at the app root would do the same).
 */
export const OVERLAYS_BY_Z_INDEX = {
  provide: OVERLAY_DEFAULT_CONFIG,
  useValue: { usePopover: false },
};

/**
 * Placement of a popover (menu, list, calendar) as nuytek asks: under its trigger, above when
 * there is more room there, flipped to the other edge of the trigger when its own side lacks the
 * room, never past the viewport edge (it shrinks and scrolls instead), and
 * closed once the trigger has scrolled out of view. Call it in an injection context and bind the
 * result to `[cdkConnectedOverlay]`.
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

/**
 * Returns the function that puts focus back on a popover's trigger. Only a keyboard user is
 * scrolled to the trigger: a popover that closed because the page scrolled must not pull a
 * pointer or touch user back.
 */
export function injectTriggerFocus(): (trigger: HTMLElement) => void {
  const modality = inject(InputModalityDetector);
  return (trigger) => trigger.focus({ preventScroll: modality.mostRecentModality !== 'keyboard' });
}
