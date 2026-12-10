import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

const CONNECTION_URL = '/api/linear/connection';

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
}
