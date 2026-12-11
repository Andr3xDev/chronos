import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { IsoDate, addDays, parseIsoDate, toIsoDate, todayIso } from '../ui/date-picker/plain-date';
import { CalendarView, VIEW_DAYS } from './calendar-view';
import { Clock } from './clock';
import { CompactLayout } from './compact-layout';
import { baseHourHeight } from './grid/grid-geometry';
import { ZOOM_BUTTON_STEP, ZOOM_MAX, ZOOM_MIN, applyZoomFactor, zoomByWheel } from './grid/zoom';
import { dayRangeUtc } from './time/zone-time';

const DEFAULT_ZOOM = 1;
/** The week opens with yesterday first, so the grid shows a day of context before today. */
const DAYS_BEFORE_TODAY = 1;

const shiftIso = (iso: IsoDate, days: number): IsoDate =>
  toIsoDate(addDays(parseIsoDate(iso)!, days));

/**
 * What the calendar shows: view, visible days, widened day and zoom. Signals only, no DOM, so
 * other features (editing, the Linear panel) inject it to read the range and the geometry.
 * The anchored range does not follow the clock past midnight; only `goToToday` re-anchors it.
 */
@Injectable({ providedIn: 'root' })
export class CalendarState {
  private readonly clock = inject(Clock);

  private readonly viewState = signal<CalendarView>('WEEK');
  private readonly startDateState = signal<IsoDate>(this.todayAnchor());
  private readonly widenedDayState = signal<IsoDate | null>(null);
  private readonly zoomState = signal(DEFAULT_ZOOM);
  private readonly viewportHeightState = signal(0);
  private readonly compactLayout = inject(CompactLayout);
  /**
   * Docked and open on a wide window, an overlay closed by default on a narrow one; a resize
   * across the line resets it.
   */
  private readonly panelOpenState = linkedSignal(() => !this.compactLayout.compact());

  readonly panelOpen = this.panelOpenState.asReadonly();
  readonly view = this.viewState.asReadonly();
  readonly startDate = this.startDateState.asReadonly();
  readonly widenedDay = this.widenedDayState.asReadonly();
  readonly zoom = this.zoomState.asReadonly();
  readonly viewportHeight = this.viewportHeightState.asReadonly();

  readonly days = computed(() =>
    Array.from({ length: VIEW_DAYS[this.viewState()] }, (_, index) =>
      shiftIso(this.startDateState(), index),
    ),
  );
  /** UTC instants of the first midnight and the midnight after the last visible day. */
  readonly range = computed(() => dayRangeUtc(this.days()));
  readonly canZoomIn = computed(() => this.zoomState() < ZOOM_MAX);
  readonly canZoomOut = computed(() => this.zoomState() > ZOOM_MIN);
  readonly hourHeight = computed(
    () => baseHourHeight(this.viewportHeightState()) * this.zoomState(),
  );

  setView(view: CalendarView): void {
    this.viewState.set(view);
    this.widenedDayState.set(null);
  }

  previous(): void {
    this.moveBy(-this.days().length);
  }

  next(): void {
    this.moveBy(this.days().length);
  }

  goToToday(): void {
    this.startDateState.set(this.todayAnchor());
    this.widenedDayState.set(null);
  }

  /** Scrolls the range so `day` is visible, keeping the default one-day lead before it. */
  reveal(day: IsoDate): void {
    if (this.days().includes(day)) return;
    this.startDateState.set(shiftIso(day, -DAYS_BEFORE_TODAY));
    this.widenedDayState.set(null);
  }

  /** One day at a time; the same day again restores it. */
  toggleWiden(day: IsoDate): void {
    this.widenedDayState.update((current) => (current === day ? null : day));
  }

  zoomIn(): void {
    this.zoomState.update((zoom) => applyZoomFactor(zoom, ZOOM_BUTTON_STEP));
  }

  zoomOut(): void {
    this.zoomState.update((zoom) => applyZoomFactor(zoom, 1 / ZOOM_BUTTON_STEP));
  }

  resetZoom(): void {
    this.zoomState.set(DEFAULT_ZOOM);
  }

  zoomByWheel(deltaX: number, deltaY: number): void {
    const factor = zoomByWheel(deltaX, deltaY);
    if (factor !== 1) this.zoomState.update((zoom) => applyZoomFactor(zoom, factor));
  }

  togglePanel(): void {
    this.panelOpenState.update((open) => !open);
  }

  setViewportHeight(height: number): void {
    this.viewportHeightState.set(height);
  }

  private moveBy(days: number): void {
    this.startDateState.update((start) => shiftIso(start, days));
    this.widenedDayState.set(null);
  }

  private todayAnchor(): IsoDate {
    return shiftIso(todayIso(this.clock.now()), -DAYS_BEFORE_TODAY);
  }
}
