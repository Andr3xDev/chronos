import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { HOURS_PER_DAY } from '../calendar/grid/grid-geometry';

export interface WorkingHours {
  readonly enabled: boolean;
  readonly startHour: number;
  readonly endHour: number;
}

const STORAGE_KEY = 'chronos.working-hours';
export const DEFAULT_WORKING_HOURS: WorkingHours = { enabled: false, startHour: 9, endHour: 18 };
const LAST_START_HOUR = 23;
const FIRST_END_HOUR = 1;

/** Whole hours, start 0-23, end 1-24, end after start. */
export const isValidWorkingRange = (startHour: number, endHour: number): boolean =>
  Number.isInteger(startHour) &&
  Number.isInteger(endHour) &&
  startHour >= 0 &&
  startHour <= LAST_START_HOUR &&
  endHour >= FIRST_END_HOUR &&
  endHour <= HOURS_PER_DAY &&
  endHour > startHour;

/** Client-only preference, like `ThemeService`: localStorage, never the settings document. */
@Injectable({ providedIn: 'root' })
export class WorkingHoursService {
  private readonly document = inject(DOCUMENT);
  private readonly state = signal(this.readStored());

  readonly enabled = () => this.state().enabled;
  readonly startHour = () => this.state().startHour;
  readonly endHour = () => this.state().endHour;

  setEnabled(enabled: boolean): void {
    this.update({ ...this.state(), enabled });
  }

  setStartHour(startHour: number): void {
    if (isValidWorkingRange(startHour, this.state().endHour)) {
      this.update({ ...this.state(), startHour });
    }
  }

  setEndHour(endHour: number): void {
    if (isValidWorkingRange(this.state().startHour, endHour)) {
      this.update({ ...this.state(), endHour });
    }
  }

  private update(next: WorkingHours): void {
    this.state.set(next);
    try {
      this.document.defaultView?.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage is unavailable or full: the choice still applies until the page closes.
    }
  }

  private readStored(): WorkingHours {
    try {
      const raw = this.document.defaultView?.localStorage.getItem(STORAGE_KEY);
      const stored = raw ? (JSON.parse(raw) as Partial<WorkingHours> | null) : null;
      if (
        typeof stored?.enabled === 'boolean' &&
        typeof stored.startHour === 'number' &&
        typeof stored.endHour === 'number' &&
        isValidWorkingRange(stored.startHour, stored.endHour)
      ) {
        return { enabled: stored.enabled, startHour: stored.startHour, endHour: stored.endHour };
      }
    } catch {
      // Unreadable or malformed storage falls back to the default.
    }
    return DEFAULT_WORKING_HOURS;
  }
}
