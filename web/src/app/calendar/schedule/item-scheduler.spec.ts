import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { LanguageService } from '../../i18n/language.service';
import { LinearItem } from '../../linear/linear-item.model';
import { ToastRequest, ToastService } from '../../ui/toast/toast.service';
import { EventEditor } from '../editing/event-editor';
import { EventSaver } from '../editing/event-saver';
import { CalendarEvents } from '../events/calendar-events';
import { CalendarEvent } from '../events/event.model';
import { EventsApi } from '../events/events-api';
import { CalendarHighlight } from '../highlight/calendar-highlight';
import { ItemScheduler } from './item-scheduler';

const item = {
  title: 'Fix login',
  link: { provider: 'LINEAR', kind: 'ISSUE', externalId: 'a' },
} as LinearItem;

describe('ItemScheduler undo', () => {
  const events = signal<CalendarEvent[]>([]);
  const remove = vi.fn();
  let toasts: ToastRequest[];

  const undo = () => toasts.at(-1)?.action?.run();

  beforeEach(() => {
    events.set([]);
    remove.mockReset().mockReturnValue(of(true));
    toasts = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: EventsApi,
          useValue: {
            freeSlot: () =>
              of({ start: '2026-12-10T14:00:00.000Z', end: '2026-12-10T15:00:00.000Z' }),
          },
        },
        {
          provide: EventSaver,
          useValue: {
            create: (draft: CalendarEvent) => {
              const saved = { ...draft, source: 'CHRONOS' } as CalendarEvent;
              events.set([saved]);
              return of(saved);
            },
            request: () => events.set([]),
            delete: remove,
          },
        },
        { provide: CalendarEvents, useValue: { events, isLoading: signal(false) } },
        { provide: ToastService, useValue: { show: (toast: ToastRequest) => toasts.push(toast) } },
        { provide: LanguageService, useValue: { t: (key: string) => key } },
        { provide: CalendarHighlight, useValue: { flash: () => undefined } },
      ],
    });
  });

  it('deletes the booking when Undo is pressed untouched', () => {
    TestBed.inject(ItemScheduler).schedule(item);
    TestBed.tick();
    undo();
    expect(remove).toHaveBeenCalledOnce();
  });

  it('keeps an edited booking that left the loaded range', () => {
    TestBed.inject(ItemScheduler).schedule(item);
    const [booking] = events();
    TestBed.inject(EventEditor).change(booking.id, { title: 'Moved' });
    TestBed.tick();
    undo();
    expect(remove).not.toHaveBeenCalled();
  });
});
