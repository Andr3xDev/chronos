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
import { LanguageService } from '../../i18n/language.service';
import { todayIso } from '../../ui/date-picker/plain-date';
import { CalendarState } from '../calendar-state';
import { Clock } from '../clock';
import { formatHour } from '../time/format-time';
import { minuteOfDay } from '../time/zone-time';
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
  imports: [DayHeader],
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
  private readonly clock = inject(Clock);
  private readonly destroyRef = inject(DestroyRef);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  readonly dayColumns = viewChild.required<ElementRef<HTMLElement>>('dayColumns');

  private lastHourHeight: number | null = null;
  /** The browser clamps `scrollTop` once the body shrinks, so zoom must start from the pre-resize value. */
  private lastScrollTop = 0;
  private initialScrollDone = false;
  /** PR2 has no event load, so there is nothing to wait for before the initial scroll. */
  private readonly eventsSettled = true;

  protected readonly hours = HOURS;
  protected readonly hourHeight = this.state.hourHeight;
  protected readonly today = computed(() => todayIso(this.clock.now()));
  protected readonly columnTemplate = computed(() =>
    columnTemplate(
      columnFractions(
        this.state.days().length,
        this.state.days().indexOf(this.state.widenedDay() ?? ''),
        this.state.view(),
      ),
    ),
  );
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

  private syncScroll(): void {
    const viewportHeight = this.state.viewportHeight();
    const hourHeight = this.state.hourHeight();
    const scroller = this.scroller().nativeElement;
    const decide = () =>
      nextScrollAction({
        viewportHeight,
        eventsSettled: this.eventsSettled,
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
        firstEventMinute: null,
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
