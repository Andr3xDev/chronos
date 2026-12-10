import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { LanguageService } from '../../i18n/language.service';
import { ToastService } from '../../ui/toast/toast.service';
import { CalendarEvents } from '../events/calendar-events';
import { CalendarEvent } from '../events/event.model';
import { EventsApi } from '../events/events-api';
import { EventSaver } from './event-saver';

const stored: CalendarEvent = {
  id: 'e1',
  title: 'Stored',
  type: 'EVENT',
  start: '2026-05-04T14:00:00Z',
  end: '2026-05-04T15:00:00Z',
  source: 'CHRONOS',
  links: [],
};

const titled = (title: string): CalendarEvent => ({ ...stored, title });
const notFound = new HttpErrorResponse({ status: HttpStatusCode.NotFound });
const serverError = new HttpErrorResponse({ status: HttpStatusCode.InternalServerError });

describe('EventSaver', () => {
  let saver: EventSaver;
  let puts: Subject<CalendarEvent>[];
  let deletes: Subject<void>[];
  const replace = vi.fn();
  const remove = vi.fn();
  const upsert = vi.fn();
  const show = vi.fn();

  beforeEach(() => {
    puts = [];
    deletes = [];
    replace.mockReset().mockImplementation(() => {
      const put = new Subject<CalendarEvent>();
      puts.push(put);
      return put;
    });
    remove.mockReset();
    upsert.mockReset();
    show.mockReset();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: EventsApi,
          useValue: {
            replace,
            delete: () => {
              const del = new Subject<void>();
              deletes.push(del);
              return del;
            },
          },
        },
        { provide: CalendarEvents, useValue: { upsert, remove } },
        { provide: ToastService, useValue: { show } },
        { provide: LanguageService, useValue: { t: (key: string) => key } },
      ],
    });
    saver = TestBed.inject(EventSaver);
  });

  it('collapses a burst into one follow-up with the latest values', () => {
    saver.request(stored, titled('A'));
    saver.request(titled('A'), titled('B'));
    saver.request(titled('B'), titled('C'));
    expect(replace).toHaveBeenCalledTimes(1);

    puts[0].next(titled('A'));
    expect(replace).toHaveBeenCalledTimes(2);
    expect(replace.mock.calls[1][1].title).toBe('C');
  });

  it('ignores a PUT result that arrives after the event was deleted', () => {
    saver.request(stored, titled('A'));
    saver.delete('e1').subscribe();
    deletes[0].next();
    deletes[0].complete();
    upsert.mockClear();

    puts[0].next(titled('A'));
    expect(upsert).not.toHaveBeenCalled();
  });

  it('removes the event and warns when the PUT answers 404', () => {
    saver.request(stored, titled('A'));
    puts[0].error(notFound);
    expect(remove).toHaveBeenCalledWith('e1');
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ tone: 'warning' }));
  });

  it('reverts a failed PUT and drops the changes queued behind it', () => {
    saver.request(stored, titled('A'));
    saver.request(titled('A'), titled('B'));
    puts[0].error(serverError);

    expect(upsert).toHaveBeenCalledWith(stored);
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ tone: 'danger' }));
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('keeps the slot when the DELETE fails, so no second PUT starts while the first is in flight', () => {
    saver.request(stored, titled('A'));
    let removed: boolean | undefined;
    saver.delete('e1').subscribe((value) => (removed = value));
    deletes[0].error(serverError);
    expect(removed).toBe(false);
    expect(remove).not.toHaveBeenCalled();

    saver.request(titled('A'), titled('B'));
    expect(replace).toHaveBeenCalledTimes(1);

    puts[0].next(titled('A'));
    expect(replace).toHaveBeenCalledTimes(2);
    expect(replace.mock.calls[1][1].title).toBe('B');
  });
});
