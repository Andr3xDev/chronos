import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BlockSettings } from './block-style.model';

const SETTINGS_URL = '/api/settings';

@Injectable({ providedIn: 'root' })
export class BlockStyleApi {
  private readonly http = inject(HttpClient);

  get(): Observable<BlockSettings> {
    return this.http.get<BlockSettings>(SETTINGS_URL);
  }

  /** Replaces the whole stored document and returns it. */
  save(settings: BlockSettings): Observable<BlockSettings> {
    return this.http.put<BlockSettings>(SETTINGS_URL, settings);
  }
}
