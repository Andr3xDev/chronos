import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { LinearItemsResponse, LinearLabel } from './linear-item.model';

const CONNECTION_URL = '/api/linear/connection';
const ITEMS_URL = '/api/linear/items';
const LABELS_URL = '/api/labels';

export type ConnectionStatus = 'CONNECTED' | 'INVALID' | 'EMPTY';

export interface ConnectionResponse {
  status: ConnectionStatus;
}

@Injectable({ providedIn: 'root' })
export class LinearApi {
  private readonly http = inject(HttpClient);

  connection(): Observable<ConnectionResponse> {
    return this.http.get<ConnectionResponse>(CONNECTION_URL);
  }

  /** The distinct labels of the open items, sorted by name; 409 when Linear is not connected. */
  labels(): Observable<readonly LinearLabel[]> {
    return this.http.get<readonly LinearLabel[]>(LABELS_URL);
  }

  /** `refresh` asks the API to skip its cache; it is sent only when true. */
  items(refresh: boolean): Observable<LinearItemsResponse> {
    return this.http.get<LinearItemsResponse>(ITEMS_URL, {
      params: refresh ? new HttpParams({ fromObject: { refresh: true } }) : undefined,
    });
  }
}
