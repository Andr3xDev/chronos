import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { LinearItemsResponse } from './linear-item.model';

const CONNECTION_URL = '/api/linear/connection';
const ITEMS_URL = '/api/linear/items';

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

  /** `refresh` asks the API to skip its cache; it is sent only when true. */
  items(refresh: boolean): Observable<LinearItemsResponse> {
    return this.http.get<LinearItemsResponse>(ITEMS_URL, {
      params: refresh ? new HttpParams({ fromObject: { refresh: true } }) : undefined,
    });
  }
}
