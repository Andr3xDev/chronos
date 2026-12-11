import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { EMPTY, Observable, catchError, finalize, switchMap, tap } from 'rxjs';
import { TranslationKey } from '../../i18n/en';
import { interpolate } from '../../i18n/interpolate';
import { LanguageService } from '../../i18n/language.service';
import { LinearItem } from '../../linear/linear-item.model';
import { linkKey } from '../../linear/link-key';
import { todayIso } from '../../ui/date-picker/plain-date';
import { ToastService } from '../../ui/toast/toast.service';
import { Clock } from '../clock';
import { EventEditor } from '../editing/event-editor';
import { DEFAULT_EVENT_MINUTES, isoTimes } from '../editing/event-times';
import { EventSaver } from '../editing/event-saver';
import { CalendarEvents } from '../events/calendar-events';
import { CalendarEvent, clampTitle } from '../events/event.model';
import { EventsApi } from '../events/events-api';
import { CalendarHighlight } from '../highlight/calendar-highlight';
import { MS_PER_MINUTE } from '../time/zone-time';
import { BookedText, bookedTitle } from './booked-text';
import { Booking, canUndoBooking, matchesSnapshot } from './booking-touch';

/**
 * Books an event for a Linear item: in the next free slot (the panel button) or where it was
 * dropped on the grid. Signals and RxJS only, no DOM.
 */
@Injectable({ providedIn: 'root' })
export class ItemScheduler {
  private readonly api = inject(EventsApi);
  private readonly saver = inject(EventSaver);
  private readonly events = inject(CalendarEvents);
  private readonly editor = inject(EventEditor);
  private readonly highlight = inject(CalendarHighlight);
  private readonly toast = inject(ToastService);
  private readonly language = inject(LanguageService);
  private readonly clock = inject(Clock);

  private readonly busyState = signal(false);
  /** One lock for every schedule button: two quick clicks would otherwise take the same free slot. */
  readonly busy = this.busyState.asReadonly();

  /** Only the latest booking can be undone: a new toast replaces the one holding the older Undo. */
  private booking: Booking | null = null;

  private readonly bookedText = computed<BookedText>(() => {
    const t = (key: TranslationKey) => this.language.t(key);
    return {
      meridiem: { am: t('calendar.am'), pm: t('calendar.pm') },
      booked: t('schedule.booked'),
      today: t('schedule.day.today'),
      tomorrow: t('schedule.day.tomorrow'),
      on: t('schedule.day.on'),
      weekdayName: (weekday) => t(`calendar.weekday.${weekday}` as TranslationKey),
      monthName: (month) => t(`calendar.month.${month}` as TranslationKey),
    };
  });

  constructor() {
    // An effect, not a check in `undo`: it must catch a popover opened and closed, or an edit, before
    // Undo is pressed. `editedIds` covers an edit that moves the event out of range in one step, where
    // the event just vanishes from `events()` and never shows as changed.
    effect(() => {
      const id = this.editor.popoverId();
      const editedIds = this.editor.editedIds();
      const events = this.events.events();
      const booking = this.booking;
      if (!booking || booking.touched) return;
      const current = events.find((event) => event.id === booking.id);
      if (
        id === booking.id ||
        editedIds.has(booking.id) ||
        (current && !matchesSnapshot(booking, current))
      ) {
        booking.touched = true;
      }
    });
  }

  /** The button path: the next free hour, with the view moved to it. */
  schedule(item: LinearItem): void {
    if (this.busyState()) return;
    this.busyState.set(true);
    this.api
      .freeSlot(DEFAULT_EVENT_MINUTES)
      .pipe(
        switchMap((slot) => {
          if (slot) return this.book(item, Date.parse(slot.start), Date.parse(slot.end), true);
          this.toast.show({
            title: this.language.t('schedule.noSlot'),
            tone: 'warning',
            action: { label: this.language.t('calendar.retry'), run: () => this.schedule(item) },
          });
          return EMPTY;
        }),
        catchError(() => {
          this.toast.show({ title: this.language.t('editor.slotFailed'), tone: 'danger' });
          return EMPTY;
        }),
        finalize(() => this.busyState.set(false)),
      )
      .subscribe();
  }

  /** The drag path: the position is explicit, so there is no slot lookup, no lock and no reveal. */
  scheduleAt(item: LinearItem, startMs: number): void {
    this.book(item, startMs, startMs + DEFAULT_EVENT_MINUTES * MS_PER_MINUTE, false).subscribe();
  }

  /** The drop-on-block path: links the item through the popover's save path; Undo removes only that link. */
  linkToEvent(item: LinearItem, eventId: string): void {
    const event = this.editor.displayedEvents().find((candidate) => candidate.id === eventId);
    if (!event) return;
    if (event.links.some((link) => linkKey(link) === linkKey(item.link))) {
      this.toast.show({ title: this.language.t('schedule.alreadyLinked'), tone: 'info' });
      return;
    }
    this.editor.addLink(eventId, item);
    this.toast.show({
      title: interpolate(this.language.t('schedule.linked'), {
        title: event.title || this.language.t('calendar.block.untitled'),
      }),
      description: item.title,
      action: {
        label: this.language.t('editor.undo'),
        run: () => this.editor.removeLink(eventId, item.link),
      },
    });
  }

  private book(
    item: LinearItem,
    startMs: number,
    endMs: number,
    reveal: boolean,
  ): Observable<CalendarEvent> {
    return this.saver
      .create({
        id: crypto.randomUUID(),
        title: clampTitle(item.title),
        type: 'EVENT',
        ...isoTimes({ startMs, endMs }),
        links: [item.link],
      })
      .pipe(
        catchError(() => {
          this.toast.show({ title: this.language.t('editor.createFailed'), tone: 'danger' });
          return EMPTY;
        }),
        tap((saved) => {
          // `create` already upserted the event, so the view can move to it.
          if (reveal) {
            this.editor.revealEvent(startMs);
            this.highlight.flash(saved.id);
          }
          this.announce(item, saved);
        }),
      );
  }

  private announce(item: LinearItem, saved: CalendarEvent): void {
    const startMs = Date.parse(saved.start);
    const endMs = Date.parse(saved.end);
    const booking: Booking = {
      id: saved.id,
      snapshot: { startMs, endMs, title: saved.title, linkKeys: saved.links.map(linkKey) },
      touched: false,
    };
    this.booking = booking;
    this.toast.show({
      title: bookedTitle({ startMs, endMs }, todayIso(this.clock.now()), this.bookedText()),
      description: item.title,
      action: { label: this.language.t('editor.undo'), run: () => this.undo(booking) },
    });
  }

  private undo(booking: Booking): void {
    // `events` keeps the previous blocks while a range loads; an event absent from it was only left
    // behind by navigation (an edit would have latched `touched`), so Undo still deletes it.
    const current = this.events.events().find((event) => event.id === booking.id);
    if (canUndoBooking(booking, current)) this.saver.delete(booking.id).subscribe();
  }
}
