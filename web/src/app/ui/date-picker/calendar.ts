import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  LOCALE_ID,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { Button } from '../button/button';
import { Icon } from '../icon/icon';
import { IconButton } from '../icon-button/icon-button';
import {
  DAYS_IN_WEEK,
  IsoDate,
  PlainDate,
  Weekday,
  YEARS_PER_PAGE,
  addMonths,
  firstWeekdayOf,
  isWithin,
  monthWeeks,
  moveFocusedDay,
  parseIsoDate,
  toIsoDate,
  toUtcDate,
  todayIso,
  yearPageStart,
} from './plain-date';

export interface CalendarLabels {
  readonly previousMonth: string;
  readonly nextMonth: string;
  readonly today: string;
  /** The accessible name of the month title, which opens the year grid, and of the grid itself. */
  readonly chooseYear: string;
  readonly previousYears: string;
  readonly nextYears: string;
}

interface DayCell {
  readonly date: PlainDate;
  readonly iso: IsoDate;
  readonly name: string;
  readonly selectable: boolean;
}

interface YearCell {
  readonly year: number;
  readonly selectable: boolean;
}

const MONTHS_IN_YEAR = 12;
/** 1 January 2023 was a Sunday: the base to name the weekdays through Intl. */
const SAMPLE_SUNDAY = { year: 2023, month: 1, day: 1 } as const;
const YEAR_KEY_STEP: Record<string, number> = {
  ArrowLeft: -1,
  ArrowUp: -1,
  ArrowRight: 1,
  ArrowDown: 1,
};

/**
 * The month grid. One day is in the Tab order; arrows move a day or a week across months, Home
 * and End the week, PageUp and PageDown the month, Shift with them the year. The month title opens
 * a grid of twelve years (arrows move between them, Escape goes back to the days), so a distant
 * date is a few steps away. Month and weekday names come from `Intl` for `locale`. The grid
 * keyboard is written here: Angular Aria's grid is a data-grid pattern that does not move across
 * months.
 */
@Component({
  selector: 'app-calendar',
  imports: [Button, Icon, IconButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './calendar.css',
  host: {
    class: 'nt-cal',
    '(keydown)': 'moveFocus($event)',
    '(keydown.escape)': 'leaveYears($event)',
  },
  template: `
    <div class="nt-cal__head" aria-live="polite">
      @if (mode() === 'years') {
        <button
          app-icon-button
          size="sm"
          icon="chevron-left"
          [label]="labels().previousYears"
          [disabled]="!hasEarlierYears()"
          (click)="showYearPage(-1)"
        ></button>
        <button type="button" class="nt-cal__month" aria-expanded="true" (click)="showDays()">
          {{ firstYear() }} – {{ firstYear() + yearsPerPage - 1 }}
          <span class="nt-cal__caret"><app-icon name="chevron-down" /></span>
        </button>
        <button
          app-icon-button
          size="sm"
          icon="chevron-right"
          [label]="labels().nextYears"
          [disabled]="!hasLaterYears()"
          (click)="showYearPage(1)"
        ></button>
      } @else {
        <button
          app-icon-button
          size="sm"
          icon="chevron-left"
          [label]="labels().previousMonth"
          (click)="showMonth(-1)"
        ></button>
        <button
          type="button"
          class="nt-cal__month"
          aria-expanded="false"
          [attr.aria-label]="labels().chooseYear + ', ' + title()"
          (click)="showYears()"
        >
          {{ title() }}
          <span class="nt-cal__caret"><app-icon name="chevron-down" /></span>
        </button>
        <button
          app-icon-button
          size="sm"
          icon="chevron-right"
          [label]="labels().nextMonth"
          (click)="showMonth(1)"
        ></button>
      }
    </div>
    @if (mode() === 'years') {
      <div
        class="nt-cal__years"
        role="group"
        [attr.aria-label]="labels().chooseYear"
        (keydown)="moveYear($event)"
      >
        @for (cell of years(); track cell.year) {
          <button
            type="button"
            class="nt-cal__year"
            [class.nt-cal__day--on]="cell.year === selectedYear()"
            [class.nt-cal__day--today]="cell.year === todayParts().year"
            [attr.aria-pressed]="cell.year === selectedYear()"
            [attr.aria-disabled]="cell.selectable ? null : 'true'"
            [tabindex]="cell.year === focusedDay().year ? 0 : -1"
            (click)="pickYear(cell)"
          >
            {{ cell.year }}
          </button>
        }
      </div>
    } @else {
      <div class="nt-cal__grid" role="grid" [attr.aria-label]="title()">
        <div class="nt-cal__row" role="row">
          @for (weekday of weekdayNames(); track weekday.short) {
            <span class="nt-cal__dow" role="columnheader" [attr.aria-label]="weekday.long">
              {{ weekday.short }}
            </span>
          }
        </div>
        @for (week of weeks(); track $index) {
          <div class="nt-cal__row" role="row">
            @for (cell of week; track $index) {
              @if (cell) {
                <button
                  type="button"
                  role="gridcell"
                  class="nt-cal__day"
                  [class.nt-cal__day--on]="cell.iso === value()"
                  [class.nt-cal__day--today]="cell.iso === today()"
                  [attr.data-day]="cell.iso"
                  [attr.aria-label]="cell.name"
                  [attr.aria-selected]="cell.iso === value()"
                  [attr.aria-current]="cell.iso === today() ? 'date' : null"
                  [attr.aria-disabled]="cell.selectable ? null : 'true'"
                  [tabindex]="cell.iso === focusedIso() ? 0 : -1"
                  (click)="pick(cell.date)"
                >
                  {{ cell.date.day }}
                </button>
              } @else {
                <span role="gridcell"></span>
              }
            }
          </div>
        }
      </div>
    }
    <div class="nt-cal__foot">
      <button
        app-button
        variant="ghost"
        size="sm"
        [disabled]="!isSelectable(today())"
        (click)="pickToday()"
      >
        {{ labels().today }}
      </button>
    </div>
  `,
})
export class Calendar {
  /** The chosen day, `YYYY-MM-DD`. */
  readonly value = model<IsoDate | null>(null);
  readonly min = input<IsoDate>();
  readonly max = input<IsoDate>();
  readonly locale = input(inject(LOCALE_ID));
  /** 0 is Sunday, 1 Monday. Defaults to the first day of the week in `locale`. */
  readonly firstDayOfWeek = input<Weekday>();
  readonly labels = input.required<CalendarLabels>();
  /** The day marked as today. Defaults to the person's current date. */
  readonly today = input<IsoDate>(todayIso());
  /** Moves focus to the day grid when it appears, for a calendar opened from a field. */
  readonly autoFocus = input(false, { transform: booleanAttribute });

  protected readonly yearsPerPage = YEARS_PER_PAGE;
  protected readonly mode = signal<'days' | 'years'>('days');

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  private readonly focused = signal<PlainDate | null>(null);
  protected readonly todayParts = computed(
    () => parseIsoDate(this.today()) ?? parseIsoDate(todayIso())!,
  );
  /** The day in the Tab order: the one last focused, else the chosen one, else today. */
  protected readonly focusedDay = computed(
    () => this.focused() ?? parseIsoDate(this.value()) ?? this.todayParts(),
  );
  protected readonly focusedIso = computed(() => toIsoDate(this.focusedDay()));
  private readonly weekStart = computed(
    () => this.firstDayOfWeek() ?? firstWeekdayOf(this.locale()),
  );

  private readonly dayFormat = computed(
    () => new Intl.DateTimeFormat(this.locale(), { dateStyle: 'long', timeZone: 'UTC' }),
  );
  protected readonly weeks = computed(() => {
    const { year, month } = this.focusedDay();
    return monthWeeks(year, month, this.weekStart()).map((week) =>
      week.map((date): DayCell | null => {
        if (!date) return null;
        const iso = toIsoDate(date);
        return {
          date,
          iso,
          name: this.dayFormat().format(toUtcDate(date)),
          selectable: this.isSelectable(iso),
        };
      }),
    );
  });
  protected readonly title = computed(() =>
    new Intl.DateTimeFormat(this.locale(), {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(toUtcDate(this.focusedDay())),
  );
  protected readonly weekdayNames = computed(() => {
    const short = new Intl.DateTimeFormat(this.locale(), { weekday: 'short', timeZone: 'UTC' });
    const long = new Intl.DateTimeFormat(this.locale(), { weekday: 'long', timeZone: 'UTC' });
    return Array.from({ length: DAYS_IN_WEEK }, (_, offset) => {
      const weekday = (this.weekStart() + offset) % DAYS_IN_WEEK;
      const date = toUtcDate({ ...SAMPLE_SUNDAY, day: SAMPLE_SUNDAY.day + weekday });
      return { short: short.format(date), long: long.format(date) };
    });
  });

  protected readonly selectedYear = computed(() => parseIsoDate(this.value())?.year);
  protected readonly firstYear = computed(() => yearPageStart(this.focusedDay().year));
  private readonly yearBounds = computed(() => ({
    min: parseIsoDate(this.min())?.year,
    max: parseIsoDate(this.max())?.year,
  }));
  protected readonly years = computed(() =>
    Array.from({ length: YEARS_PER_PAGE }, (_, offset): YearCell => {
      const year = this.firstYear() + offset;
      return { year, selectable: this.isYearSelectable(year) };
    }),
  );
  protected readonly hasEarlierYears = computed(() => {
    const { min } = this.yearBounds();
    return min === undefined || this.firstYear() > min;
  });
  protected readonly hasLaterYears = computed(() => {
    const { max } = this.yearBounds();
    return max === undefined || this.firstYear() + YEARS_PER_PAGE - 1 < max;
  });

  constructor() {
    // A value set from outside brings its month into view.
    effect(() => {
      const value = parseIsoDate(this.value());
      if (value) this.focused.set(value);
    });
    afterNextRender(
      () => {
        if (this.autoFocus()) this.focusDay();
      },
      { injector: this.injector },
    );
  }

  protected isSelectable(iso: IsoDate): boolean {
    return isWithin(iso, this.min(), this.max());
  }

  private isYearSelectable(year: number): boolean {
    const { min, max } = this.yearBounds();
    return (min === undefined || year >= min) && (max === undefined || year <= max);
  }

  protected showMonth(offset: number): void {
    this.focused.set(addMonths(this.focusedDay(), offset));
  }

  protected showYears(): void {
    this.mode.set('years');
    this.focusAfterRender('.nt-cal__year[tabindex="0"]');
  }

  protected showDays(): void {
    this.mode.set('days');
    this.focusAfterRender(`[data-day="${this.focusedIso()}"]`);
  }

  protected showYearPage(offset: number): void {
    this.focused.set(addMonths(this.focusedDay(), offset * YEARS_PER_PAGE * MONTHS_IN_YEAR));
    // The button that reached the last page is disabled now and would drop focus.
    if (!(offset < 0 ? this.hasEarlierYears() : this.hasLaterYears())) {
      this.focusAfterRender('.nt-cal__year[tabindex="0"]');
    }
  }

  /** Keeps the month and day of the view, or the last day of a shorter month, in the chosen year. */
  protected pickYear({ year, selectable }: YearCell): void {
    if (!selectable) return;
    this.focused.set(
      addMonths(this.focusedDay(), (year - this.focusedDay().year) * MONTHS_IN_YEAR),
    );
    this.showDays();
  }

  /** A day outside `min` and `max` takes focus but is not chosen. */
  protected pick(day: PlainDate): void {
    this.focused.set(day);
    const iso = toIsoDate(day);
    if (this.isSelectable(iso)) this.value.set(iso);
  }

  protected pickToday(): void {
    this.mode.set('days');
    this.pick(this.todayParts());
  }

  protected moveFocus(event: KeyboardEvent): void {
    if (!(event.target as Element).closest('[data-day]')) return;
    const next = moveFocusedDay(this.focusedDay(), event.key, event.shiftKey, this.weekStart());
    if (!next) return;
    event.preventDefault();
    this.focused.set(next);
    this.focusAfterRender(`[data-day="${toIsoDate(next)}"]`);
  }

  /** In the year grid, Escape from anywhere in the calendar goes back to the days without closing the popover around it. */
  protected leaveYears(event: Event): void {
    if (this.mode() !== 'years') return;
    event.preventDefault();
    event.stopPropagation();
    this.showDays();
  }

  protected moveYear(event: KeyboardEvent): void {
    const years = Array.from(
      (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.nt-cal__year'),
    );
    const from = years.indexOf(event.target as HTMLElement);
    const step = YEAR_KEY_STEP[event.key];
    const next =
      step !== undefined
        ? (from + step + years.length) % years.length
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? years.length - 1
            : -1;
    if (from < 0 || next < 0) return;
    event.preventDefault();
    years[next].focus();
  }

  private focusDay(): void {
    this.element.querySelector<HTMLElement>(`[data-day="${this.focusedIso()}"]`)?.focus();
  }

  private focusAfterRender(selector: string): void {
    afterNextRender(() => this.element.querySelector<HTMLElement>(selector)?.focus(), {
      injector: this.injector,
    });
  }
}
