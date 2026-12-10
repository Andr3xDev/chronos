import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CalendarEvent, CreateEventBody, FreeSlot, ReplaceEventBody } from './event.model';

const EVENTS_URL = '/api/events';

@Injectable({ providedIn: 'root' })
export class EventsApi {
  private readonly http = inject(HttpClient);

  list(from: string, to: string): Observable<CalendarEvent[]> {
    return this.http.get<CalendarEvent[]>(EVENTS_URL, {
      params: new HttpParams({ fromObject: { from, to } }),
    });
  }

  /** The first free slot of that length, or `null` when the API answers 204. */
  freeSlot(minutes: number): Observable<FreeSlot | null> {
    return this.http.get<FreeSlot | null>(`${EVENTS_URL}/free-slot`, {
      params: new HttpParams({ fromObject: { durationMinutes: minutes } }),
    });
  }

  create(body: CreateEventBody): Observable<CalendarEvent> {
    return this.http.post<CalendarEvent>(EVENTS_URL, body);
  }

  replace(id: string, body: ReplaceEventBody): Observable<CalendarEvent> {
    return this.http.put<CalendarEvent>(`${EVENTS_URL}/${id}`, body);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${EVENTS_URL}/${id}`);
  }
}
