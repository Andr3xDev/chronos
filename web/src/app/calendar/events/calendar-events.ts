import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { LanguageService } from '../../i18n/language.service';
import { ToastService } from '../../ui/toast/toast.service';
import { CalendarState } from '../calendar-state';
import { CalendarEvent } from './event.model';
import { EventsApi } from './events-api';
import { Overlay, mergeEvents, overlapsRange, pruneOverlay } from './merge-events';

/**
 * The events of the visible range. The resource value is never written and is not the source of
 * truth: a range change drops it, so the last resolved list is kept in `loaded`, and saves are laid
 * over it so a load that started before a save cannot erase it.
 */
@Injectable({ providedIn: 'root' })
export class CalendarEvents {
  private readonly state = inject(CalendarState);
  private readonly api = inject(EventsApi);
  private readonly toast = inject(ToastService);
  private readonly language = inject(LanguageService);

  private requestSeq = 0;
  private readonly loaded = signal<readonly CalendarEvent[]>([]);
  private readonly overlay = signal<Overlay>(new Map());
  private readonly settledState = signal(false);

  private readonly resource = rxResource({
    params: () => this.state.range(),
    stream: ({ params }) => {
      const seq = ++this.requestSeq;
      return this.api.list(params.from, params.to).pipe(map((events) => ({ events, seq })));
    },
  });

  /** Sorted by start then end. */
  readonly events = computed(() => mergeEvents(this.loaded(), this.overlay(), this.state.range()));
  /**
   * `events` limited to the visible range. Use it where the previous range's leftovers, drawn while
   * a new range loads, must not count (hours, the Undo check).
   */
  readonly rangeEvents = computed(() =>
    this.events().filter((event) => overlapsRange(event, this.state.range())),
  );
  /** The first load has finished, whether it worked or not. */
  readonly settled = this.settledState.asReadonly();
  readonly isLoading = computed(() => this.resource.isLoading());

  constructor() {
    effect(() => {
      const status = this.resource.status();
      if (status === 'resolved') {
        const { events, seq } = this.resource.value()!;
        this.loaded.set(events);
        this.overlay.update((overlay) => pruneOverlay(overlay, seq));
        this.settledState.set(true);
      } else if (status === 'error') {
        this.settledState.set(true);
        untracked(() =>
          this.toast.show({
            title: this.language.t('calendar.loadFailed'),
            tone: 'danger',
            action: { label: this.language.t('calendar.retry'), run: () => this.reload() },
          }),
        );
      }
    });
  }

  /** Call with the server's response once a create or replace succeeds. */
  upsert(event: CalendarEvent): void {
    this.setOverlay(event.id, event);
  }

  /** Call once a delete succeeds. */
  remove(id: string): void {
    this.setOverlay(id, null);
  }

  reload(): void {
    this.resource.reload();
  }

  private setOverlay(id: string, event: CalendarEvent | null): void {
    this.overlay.update((overlay) => new Map(overlay).set(id, { event, seq: this.requestSeq }));
  }
}
