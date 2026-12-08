import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Injectable, inject, signal } from '@angular/core';
import { StateTone } from '../tone';

export interface ToastAction {
  /** One short word: "Undo", "Retry". */
  readonly label: string;
  readonly run: () => void;
}

export interface ToastRequest {
  /** A few words in the past tense: "Event saved". */
  readonly title: string;
  readonly description?: string;
  readonly tone?: StateTone;
  readonly action?: ToastAction;
  /** Milliseconds before it closes; `null` keeps it until it is dismissed. */
  readonly duration?: number | null;
}

export interface Toast extends ToastRequest {
  readonly id: number;
  readonly tone: StateTone;
}

export type ToastHold = 'pointer' | 'focus';

const DEFAULT_DURATION_MS = 5000;
/** Longer with an action, so the person can reach "Undo". */
const ACTION_DURATION_MS = 8000;
/** After a pause a toast always has this long left, so it never vanishes the instant the pointer leaves. */
const MIN_REMAINING_MS = 500;

/**
 * The one toast on screen. A new toast replaces the one showing, so a stale "Undo" never lingers.
 * It closes by itself after `duration` (never for `danger`, which waits for the person) and the
 * countdown stops while the pointer or the focus is on it.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly announcer = inject(LiveAnnouncer);
  private readonly active = signal<Toast | null>(null);
  readonly current = this.active.asReadonly();

  private nextId = 0;
  private holds = new Set<ToastHold>();
  private remainingMs: number | null = null;
  private startedAt = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private regionReady = false;

  show(request: ToastRequest): void {
    this.stopTimer();
    this.holds.clear();
    const tone = request.tone ?? 'neutral';
    this.active.set({ ...request, tone, id: ++this.nextId });

    this.remainingMs =
      request.duration !== undefined
        ? request.duration
        : tone === 'danger'
          ? null
          : request.action
            ? ACTION_DURATION_MS
            : DEFAULT_DURATION_MS;
    if (this.regionReady) this.startTimer();

    const message = [request.title, request.description].filter(Boolean).join('. ');
    void this.announcer.announce(
      message,
      tone === 'danger' || tone === 'warning' ? 'assertive' : 'polite',
    );
  }

  /**
   * The region calls this once it is on screen. The app root loads it when the browser is idle, so
   * a toast shown earlier waits for it and counts its time from here, not from `show`.
   */
  markRegionReady(): void {
    this.regionReady = true;
    this.startTimer();
  }

  dismiss(): void {
    this.stopTimer();
    this.holds.clear();
    this.remainingMs = null;
    this.active.set(null);
  }

  /** Runs the action of the toast showing and closes it. */
  runAction(): void {
    const action = this.active()?.action;
    this.dismiss();
    action?.run();
  }

  /** The pointer or the focus enters (`true`) or leaves (`false`) the toast. */
  hold(source: ToastHold, held: boolean): void {
    if (held) this.holds.add(source);
    else this.holds.delete(source);

    if (this.holds.size) this.pauseTimer();
    else this.startTimer();
  }

  private startTimer(): void {
    if (this.remainingMs === null || this.timer !== undefined) return;
    this.startedAt = Date.now();
    this.timer = setTimeout(() => this.dismiss(), this.remainingMs);
  }

  private pauseTimer(): void {
    if (this.timer === undefined || this.remainingMs === null) return;
    this.remainingMs = Math.max(MIN_REMAINING_MS, this.remainingMs - (Date.now() - this.startedAt));
    this.stopTimer();
  }

  private stopTimer(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }
}
