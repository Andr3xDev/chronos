import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { LanguageService } from '../../i18n/language.service';
import {
  SaveSlot,
  markSent,
  nextToSend,
  onFailed,
  onSaved,
  queueChange,
} from '../../shared/save-queue';
import { ToastService } from '../../ui/toast/toast.service';
import { CalendarEvent, EventLink, ReplaceEventBody } from '../events/event.model';
import { CalendarEvents } from '../events/calendar-events';
import { EventsApi } from '../events/events-api';
import { EventDraft } from './draft-content';

const sameLinks = (a: readonly EventLink[], b: readonly EventLink[]): boolean =>
  a.length === b.length &&
  a.every((link, index) => link.kind === b[index].kind && link.externalId === b[index].externalId);

const sameEvent = (a: CalendarEvent, b: CalendarEvent): boolean =>
  a.title === b.title &&
  a.type === b.type &&
  a.start === b.start &&
  a.end === b.end &&
  sameLinks(a.links, b.links);

const bodyOf = (event: ReplaceEventBody): ReplaceEventBody => ({
  title: event.title,
  type: event.type,
  start: event.start,
  end: event.end,
  links: event.links,
});

/**
 * Saves edits of existing events: one request in flight per event, optimistic in the list, a burst
 * collapsed into one follow-up with the latest values, a failure reverting to what the server has.
 */
@Injectable({ providedIn: 'root' })
export class EventSaver {
  private readonly api = inject(EventsApi);
  private readonly events = inject(CalendarEvents);
  private readonly toast = inject(ToastService);
  private readonly language = inject(LanguageService);

  private readonly slots = new Map<string, SaveSlot<CalendarEvent>>();

  /** `current` is the event as the list shows it now; `desired` replaces it. */
  request(current: CalendarEvent, desired: CalendarEvent): void {
    this.slots.set(desired.id, queueChange(this.slots.get(desired.id), current, desired));
    this.events.upsert(desired);
    this.pump(desired.id);
  }

  /** The single create path: one `POST`, and the saved event joins the list. */
  create(event: EventDraft): Observable<CalendarEvent> {
    return this.api
      .create({ id: event.id, ...bodyOf(event) })
      .pipe(tap((saved) => this.events.upsert(saved)));
  }

  /** Emits `true` once the event is gone, `false` when the delete failed and the event stays. */
  delete(id: string): Observable<boolean> {
    return this.api.delete(id).pipe(
      map(() => true),
      catchError((error: unknown) => (isNotFound(error) ? of(true) : this.deleteFailed())),
      tap((removed) => {
        // On failure the slot stays, so a PUT still in flight reconciles and no second one starts.
        if (!removed) return;
        this.slots.delete(id);
        this.events.remove(id);
      }),
    );
  }

  private pump(id: string): void {
    const slot = this.slots.get(id);
    if (!slot) return;
    const next = nextToSend(slot, sameEvent);
    if (next === null) {
      if (slot.inFlight === null) this.slots.delete(id);
      return;
    }
    this.slots.set(id, markSent(slot, next));
    this.api.replace(id, bodyOf(next)).subscribe({
      next: (saved) => this.saved(next, saved),
      error: (error: unknown) => this.failed(next, error),
    });
  }

  /** A result for a request that is no longer the one in flight (event deleted or gone) is ignored. */
  private slotOf(sent: CalendarEvent): SaveSlot<CalendarEvent> | undefined {
    const slot = this.slots.get(sent.id);
    return slot?.inFlight === sent ? slot : undefined;
  }

  private saved(sent: CalendarEvent, saved: CalendarEvent): void {
    const slot = this.slotOf(sent);
    if (!slot) return;
    const confirmed = onSaved(slot, saved);
    this.slots.set(sent.id, confirmed);
    // With a follow-up pending the optimistic value stays shown; upserting `saved` would flicker back.
    if (nextToSend(confirmed, sameEvent) === null) this.events.upsert(saved);
    this.pump(sent.id);
  }

  private failed(sent: CalendarEvent, error: unknown): void {
    const slot = this.slotOf(sent);
    if (!slot) return;
    if (isNotFound(error)) {
      this.slots.delete(sent.id);
      this.events.remove(sent.id);
      this.toast.show({ title: this.language.t('editor.eventGone'), tone: 'warning' });
      return;
    }
    const reverted = onFailed(slot);
    this.slots.set(sent.id, reverted);
    this.events.upsert(reverted.confirmed);
    this.toast.show({ title: this.language.t('editor.saveFailed'), tone: 'danger' });
    this.pump(sent.id);
  }

  private deleteFailed(): Observable<boolean> {
    this.toast.show({ title: this.language.t('editor.deleteFailed'), tone: 'danger' });
    return of(false);
  }
}

const isNotFound = (error: unknown): boolean =>
  error instanceof HttpErrorResponse && error.status === HttpStatusCode.NotFound;
