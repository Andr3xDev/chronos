import {
  WHEEL_IN,
  WHEEL_OUT,
  ZOOM_BUTTON_STEP,
  applyZoomFactor,
  scrollTopAfterZoom,
  zoomByWheel,
} from './zoom';

describe('zoom', () => {
  it('steps and clamps', () => {
    expect(applyZoomFactor(1, ZOOM_BUTTON_STEP)).toBe(1.25);
    expect(applyZoomFactor(2.8, ZOOM_BUTTON_STEP)).toBe(3);
    expect(applyZoomFactor(0.6, 1 / ZOOM_BUTTON_STEP)).toBe(0.5);
  });

  it('rounds to two decimals', () => {
    expect(applyZoomFactor(1.25, ZOOM_BUTTON_STEP)).toBe(1.56);
  });

  it('zooms in on a wheel up and out on a wheel down', () => {
    expect(zoomByWheel(0, -100)).toBe(WHEEL_IN);
    expect(zoomByWheel(0, 100)).toBe(WHEEL_OUT);
  });

  it('reads deltaX when deltaY is 0', () => {
    expect(zoomByWheel(-100, 0)).toBe(WHEEL_IN);
    expect(zoomByWheel(100, 0)).toBe(WHEEL_OUT);
  });

  describe('scrollTopAfterZoom', () => {
    const viewportHeight = 600;

    it('keeps the center hour from 100% to 125%', () => {
      const oldHourHeight = 50;
      const centerHour = 14;
      const scrollTop = centerHour * oldHourHeight - viewportHeight / 2;

      const top = scrollTopAfterZoom({
        scrollTop,
        viewportHeight,
        oldHourHeight,
        newHourHeight: 62.5,
      });

      expect((top + viewportHeight / 2) / 62.5).toBeCloseTo(centerHour);
    });

    it('clamps at the top', () => {
      expect(
        scrollTopAfterZoom({ scrollTop: 0, viewportHeight, oldHourHeight: 50, newHourHeight: 25 }),
      ).toBe(0);
    });

    it('clamps at the bottom', () => {
      const newHourHeight = 50;
      const top = scrollTopAfterZoom({
        scrollTop: 24 * 60 - viewportHeight,
        viewportHeight,
        oldHourHeight: 60,
        newHourHeight,
      });

      expect(top).toBe(24 * newHourHeight - viewportHeight);
    });
  });
});
