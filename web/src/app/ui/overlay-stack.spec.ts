import { hasOpenOverlay } from './overlay-stack';

const layer = (html: string): HTMLElement => {
  const element = document.createElement('div');
  element.innerHTML = html;
  return element;
};

describe('hasOpenOverlay', () => {
  it('is false for an empty container', () => {
    expect(hasOpenOverlay(document.createElement('div'))).toBe(false);
  });

  it('ignores a tooltip layer', () => {
    const container = document.createElement('div');
    container.append(layer('<div class="app-layer--tooltip"></div>'));
    expect(hasOpenOverlay(container)).toBe(false);
  });

  it('is true for a dialog or popover layer, even beside a tooltip', () => {
    const container = document.createElement('div');
    container.append(
      layer('<div role="dialog"></div>'),
      layer('<div class="app-layer--tooltip"></div>'),
    );
    expect(hasOpenOverlay(container)).toBe(true);
  });
});
