import { CdkScrollable } from '@angular/cdk/scrolling';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  untracked,
  viewChild,
} from '@angular/core';
import { BlockStyleStore } from '../../block-style/block-style-store';
import { LanguageService } from '../../i18n/language.service';
import { todayIso } from '../../ui/date-picker/plain-date';
import { injectTriggerFocus } from '../../ui/popover';
import { CalendarState } from '../calendar-state';
import { Clock } from '../clock';
import { EventBlock } from '../blocks/event-block';
import { assignLanes, columnLayout, placeColumn } from '../blocks/block-layout';
import { toSegments } from '../blocks/segments';
import { EventEditor } from '../editing/event-editor';
import { GridPointer } from '../editing/grid-pointer';
import { CalendarEvents } from '../events/calendar-events';
import { ItemDrop } from '../schedule/item-drop';
import { formatHour } from '../time/format-time';
import { minuteOfDay } from '../time/zone-time';
import { WorkingHoursService } from '../../working-hours/working-hours.service';
import { DayHeader } from './day-header';
import {
  HOURS_PER_DAY,
  columnFractions,
  columnTemplate,
  gridBodyHeightPx,
  initialScrollTop,
  minutesToPx,
  nextScrollAction,
} from './grid-geometry';
import { scrollTopAfterZoom } from './zoom';

const HOURS = Array.from({ length: HOURS_PER_DAY }, (_, hour) => hour);

@Component({
  selector: 'app-time-grid',
  imports: [CdkScrollable, DayHeader, EventBlock, GridPointer, ItemDrop],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './time-grid.css',
  templateUrl: './time-grid.html',
  host: {
    role: 'region',
    '[attr.aria-label]': 'language.t("calendar.grid")',
  },
})
export class TimeGrid {
  protected readonly state = inject(CalendarState);
  protected readonly language = inject(LanguageService);
  /** The blocks wait for the saved colors, so a first paint does not flash the defaults. */
  protected readonly blockStyle = inject(BlockStyleStore);
  private readonly workingHours = inject(WorkingHoursService);
  private readonly clock = inject(Clock);
  private readonly destroyRef = inject(DestroyRef);
  private readonly calendarEvents = inject(CalendarEvents);
  private readonly editor = inject(EventEditor);
  private readonly focusBlock = injectTriggerFocus();
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  readonly dayColumns = viewChild.required<ElementRef<HTMLElement>>('dayColumns');

  private lastHourHeight: number | null = null;
  /** The browser clamps `scrollTop` once the body shrinks, so zoom must start from the pre-resize value. */
  private lastScrollTop = 0;
  private initialScrollDone = false;

  protected readonly hours = HOURS;
  /** `null` while working hours are off: no shading and no boundary lines. */
  protected readonly workRange = computed(() =>
    this.workingHours.enabled()
      ? { start: this.workingHours.startHour(), end: this.workingHours.endHour() }
      : null,
  );
  private readonly segments = computed(() =>
    toSegments(this.editor.displayedEvents(), this.state.days()),
  );
  /** Lanes do not depend on zoom, so a zoom step only re-runs `columns`. */
  private readonly laneColumns = computed(() => {
    const view = this.state.view();
    const widenedDay = this.state.widenedDay();
    const segments = this.segments();
    return this.state.days().map((day) => ({
      day,
      layout: columnLayout(view, widenedDay, day),
      lanes: assignLanes(segments.filter((segment) => segment.day === day)),
    }));
  });
  protected readonly columns = computed(() => {
    const hourHeight = this.state.hourHeight();
    return this.laneColumns().map(({ day, layout, lanes }) => ({
      day,
      layout,
      blocks: placeColumn(lanes, { layout, hourHeight }).map((placement, index) => ({
        segment: lanes[index],
        placement,
      })),
    }));
  });
  protected readonly hourHeight = this.state.hourHeight;
  protected readonly today = computed(() => todayIso(this.clock.now()));
  protected readonly fractions = computed(() =>
    columnFractions(
      this.state.days().length,
      this.state.days().indexOf(this.state.widenedDay() ?? ''),
      this.state.view(),
    ),
  );
  protected readonly columnTemplate = computed(() => columnTemplate(this.fractions()));
  protected readonly bodyHeight = computed(() =>
    gridBodyHeightPx(this.state.hourHeight(), this.state.viewportHeight()),
  );
  protected readonly nowTop = computed(() =>
    minutesToPx(minuteOfDay(this.clock.now().getTime()), this.state.hourHeight()),
  );
  protected readonly hourLabels = computed(() => {
    const meridiem = {
      am: this.language.t('calendar.am'),
      pm: this.language.t('calendar.pm'),
    };
    return HOURS.map((hour) => formatHour(hour, meridiem));
  });

  constructor() {
    afterNextRender(() => {
      const scroller = this.scroller().nativeElement;
      const observer = new ResizeObserver(() =>
        this.state.setViewportHeight(scroller.clientHeight),
      );
      observer.observe(scroller);
      scroller.addEventListener('wheel', this.zoomOnShiftWheel, { passive: false });
      scroller.addEventListener('scroll', this.trackScrollTop);
      this.destroyRef.onDestroy(() => {
        observer.disconnect();
        scroller.removeEventListener('wheel', this.zoomOnShiftWheel);
        scroller.removeEventListener('scroll', this.trackScrollTop);
      });
    });

    afterRenderEffect({ write: () => this.syncScroll() });
    afterRenderEffect({ write: () => this.applyFocusRequest() });
    afterRenderEffect({ write: () => this.applyScrollRequest() });
  }

  /**
   * Focuses what the editor asked for. A moved block can exist only after a reload, so a request
   * for a block that is not there yet is kept while events load and dropped once they settle.
   */
  private applyFocusRequest(): void {
    const request = this.editor.focusRequest();
    this.columns(); // Re-run when the columns re-render, so a block that just appeared gets focus.
    const loading = this.calendarEvents.isLoading();
    if (!request || request.target === 'NEW_EVENT') return;
    const scroller = this.scroller().nativeElement;
    if (request.target === 'GRID') {
      scroller.focus({ preventScroll: true });
    } else {
      const button = scroller.querySelector<HTMLElement>(
        `[data-event-id="${CSS.escape(request.id)}"] button`,
      );
      if (button) this.focusBlock(button);
      else if (loading) return;
    }
    this.editor.focusRequest.set(null);
  }

  /** Brings the start of a new draft into view with an hour of context above it. */
  private applyScrollRequest(): void {
    const startMs = this.editor.scrollRequest();
    const hourHeight = this.state.hourHeight();
    if (startMs === null || this.state.viewportHeight() <= 0) return;
    const scroller = this.scroller().nativeElement;
    const top = minutesToPx(minuteOfDay(startMs), hourHeight);
    const visible =
      top >= scroller.scrollTop && top <= scroller.scrollTop + scroller.clientHeight - hourHeight;
    if (!visible) scroller.scrollTop = Math.max(0, top - hourHeight);
    this.editor.clearScrollRequest();
  }

  /** Passive listeners cannot `preventDefault`, so this one is added by hand, only for Shift. */
  private readonly zoomOnShiftWheel = (event: WheelEvent): void => {
    if (!event.shiftKey) return;
    event.preventDefault();
    this.state.zoomByWheel(event.deltaX, event.deltaY);
  };

  private readonly trackScrollTop = (): void => {
    this.lastScrollTop = this.scroller().nativeElement.scrollTop;
  };

  /** The earliest real start in view; a continuation from the previous day is not one. */
  private firstEventMinute(): number | null {
    const starts = untracked(this.segments)
      .filter((segment) => !segment.continuesBefore)
      .map((segment) => segment.startMinute);
    return starts.length ? Math.min(...starts) : null;
  }

  private syncScroll(): void {
    const viewportHeight = this.state.viewportHeight();
    const hourHeight = this.state.hourHeight();
    const scroller = this.scroller().nativeElement;
    const decide = () =>
      nextScrollAction({
        viewportHeight,
        eventsSettled: this.calendarEvents.settled(),
        initialScrollDone: this.initialScrollDone,
        lastHourHeight: this.lastHourHeight,
        hourHeight,
      });

    let action = decide();
    if (action === 'RECORD') {
      this.lastHourHeight = hourHeight;
      action = decide();
    }
    if (action === 'INITIAL_SCROLL') {
      const nowMs = untracked(() => this.clock.now().getTime());
      scroller.scrollTop = initialScrollTop({
        nowMinute: minuteOfDay(nowMs),
        firstEventMinute: this.firstEventMinute(),
        hourHeight,
      });
      this.initialScrollDone = true;
    } else if (action === 'KEEP_CENTER' && this.lastHourHeight !== null) {
      scroller.scrollTop = scrollTopAfterZoom({
        scrollTop: this.lastScrollTop,
        viewportHeight,
        oldHourHeight: this.lastHourHeight,
        newHourHeight: hourHeight,
      });
    }
    if (action === 'INITIAL_SCROLL' || action === 'KEEP_CENTER') {
      this.lastHourHeight = hourHeight;
      this.lastScrollTop = scroller.scrollTop;
    }
  }
}
