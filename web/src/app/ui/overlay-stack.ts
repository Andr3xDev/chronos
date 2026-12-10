const TOOLTIP_LAYER = '.app-layer--tooltip';

const layersOf = (container: HTMLElement): Element[] =>
  Array.from(container.children).filter((layer) => !layer.querySelector(TOOLTIP_LAYER));

/**
 * Overlays are appended in the order they open, so the topmost one is the container's last child.
 * A tooltip does not count: it attaches last, so it would otherwise make the layer under it look
 * covered and swallow the first Escape.
 */
export function isTopmostOverlay(container: HTMLElement, element: HTMLElement): boolean {
  return !!layersOf(container).at(-1)?.contains(element);
}

/** Any overlay but a tooltip is open. */
export const hasOpenOverlay = (container: HTMLElement): boolean => layersOf(container).length > 0;
