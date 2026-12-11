import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { finalize } from 'rxjs';
import { LanguageService } from '../../i18n/language.service';
import { LinearItem } from '../../linear/linear-item.model';
import { ToastService } from '../../ui/toast/toast.service';
import { CalendarState } from '../calendar-state';
import { localDayIso } from '../time/zone-time';
import { CalendarEvents } from '../events/calendar-events';
import { CalendarEvent, EventLink, EventType } from '../events/event.model';
import { addLink, removeLink, titleForNewLink } from '../links/link-edit';
import { EventsApi } from '../events/events-api';
import { byStartThenEnd, overlapsRange } from '../events/merge-events';
import { DisplayedEvent, EventDraft, hasDraftContent } from './draft-content';
import { DEFAULT_EVENT_MINUTES, isoTimes } from './event-times';
import { EventSaver } from './event-saver';

export type CloseReason = 'BUTTON' | 'KEYBOARD' | 'OUTSIDE' | 'REPLACED';
export type DraftOrigin = 'TOOLBAR' | 'DRAG';

export type FocusRequest =
  | { readonly target: 'BLOCK'; readonly id: string }
  | { readonly target: 'GRID' }
  | { readonly target: 'NEW_EVENT' };

export interface DragPreview {
  readonly id: string;
  readonly startMs: number;
  readonly endMs: number;
}

/** What Undo brings back: the whole draft and how it was started. */
export interface DraftSnapshot {
  readonly draft: EventDraft;
  readonly origin: DraftOrigin;
}

export type EventPatch = Partial<Pick<CalendarEvent, 'title' | 'type' | 'start' | 'end' | 'links'>>;

const DEFAULT_TYPE: EventType = 'EVENT';

/**
 * What the calendar is editing: the draft, the event in the popover, the drag preview and the
 * requests the grid and toolbar act on (focus, scroll). Signals only, no DOM; the popover and the
 * grid report what they render through `setOriginPresent` and `registerFlush`.
 */
@Injectable({ providedIn: 'root' })
export class EventEditor {
  private readonly events = inject(CalendarEvents);
  private readonly saver = inject(EventSaver);
  private readonly api = inject(EventsApi);
  private readonly state = inject(CalendarState);
  private readonly toast = inject(ToastService);
  private readonly language = inject(LanguageService);

  private readonly draftState = signal<EventDraft | null>(null);
  private readonly popoverIdState = signal<string | null>(null);
  private readonly deleteTargetState = signal<string | null>(null);
  private readonly originPresent = signal(false);
  private readonly creating = signal(false);
  private readonly scrollRequestState = signal<number | null>(null);
  private readonly editedIdsState = signal<ReadonlySet<string>>(new Set());
  private draftOrigin: DraftOrigin = 'TOOLBAR';
  private flushPopover: (() => void) | null = null;
  private slotRequested = false;
  private deleting = false;

  readonly draft = this.draftState.asReadonly();
  /** The event or draft shown in the popover. */
  readonly popoverId = this.popoverIdState.asReadonly();
  readonly deleteTarget = this.deleteTargetState.asReadonly();
  /** Every saved event edited this session; a set, so edits before an effect runs cannot overwrite each other. */
  readonly editedIds = this.editedIdsState.asReadonly();
  /** Set by the pointer directive while a drag is previewed. */
  readonly dragPreview = signal<DragPreview | null>(null);
  /** The grid focuses what it names, then clears it; the toolbar handles `NEW_EVENT`. */
  readonly focusRequest = signal<FocusRequest | null>(null);
  /** Start instant (epoch ms) the grid scrolls into view, then clears with `clearScrollRequest`. */
  readonly scrollRequest = this.scrollRequestState.asReadonly();

  /** The popover is rendered: an id is set and its origin block exists. */
  readonly popoverOpen = computed(() => this.popoverIdState() !== null && this.originPresent());

  readonly displayedEvents = computed<DisplayedEvent[]>(() => {
    const preview = this.dragPreview();
    const draft = this.draftState();
    const shown: DisplayedEvent[] = this.events
      .events()
      .map((event) => (preview?.id === event.id ? { ...event, ...isoTimes(preview) } : event));
    if (draft) shown.push({ ...draft, source: 'CHRONOS', draft: true });
    // A preview that matches no event is a create drag in progress: show it as a draft block.
    if (preview && !shown.some((event) => event.id === preview.id)) {
      shown.push({
        id: preview.id,
        title: '',
        type: DEFAULT_TYPE,
        ...isoTimes(preview),
        links: [],
        source: 'CHRONOS',
        draft: true,
      });
    }
    return shown.sort(byStartThenEnd);
  });

  constructor() {
    // An event removed elsewhere (a 404, another tab) leaves nothing to flush, so it only closes.
    effect(() => {
      const id = this.popoverIdState();
      if (id === null || this.events.isLoading()) return;
      const exists = id === this.draftState()?.id || this.events.events().some((e) => e.id === id);
      if (!exists) untracked(() => this.popoverIdState.set(null));
    });
    // Once the new range loads the event is gone from the list and the effect above closes the
    // popover, too late to save: a flush has to find the event, so it runs as the range moves
    // away from it. An event that stays visible keeps its pending text.
    effect(() => {
      const range = this.state.range();
      untracked(() => {
        const id = this.popoverIdState();
        if (id === null) return;
        const open = this.events.events().find((event) => event.id === id);
        if (!open || !overlapsRange(open, range)) this.flushPopover?.();
      });
    });
  }

  setOriginPresent(present: boolean): void {
    this.originPresent.set(present);
  }

  /** The popover registers what saves its pending title and time text; `null` on destroy. */
  registerFlush(flush: (() => void) | null): void {
    this.flushPopover = flush;
  }

  clearScrollRequest(): void {
    this.scrollRequestState.set(null);
  }

  open(id: string): void {
    if (this.creating() || this.popoverIdState() === id) return;
    this.requestClose('REPLACED');
    this.popoverIdState.set(id);
  }

  /** The single close path: flushes the popover first, then discards a draft or hands focus back. */
  requestClose(reason: CloseReason): void {
    const id = this.popoverIdState();
    if (id === null || this.creating()) return;
    this.flushPopover?.();
    this.popoverIdState.set(null);

    const draft = this.draftState();
    if (draft?.id === id) {
      this.draftState.set(null);
      if (hasDraftContent(draft)) this.offerUndo({ draft, origin: this.draftOrigin });
    }
    if (reason === 'BUTTON' || reason === 'KEYBOARD') {
      this.focusRequest.set(
        draft?.id === id
          ? { target: this.draftOrigin === 'TOOLBAR' ? 'NEW_EVENT' : 'GRID' }
          : { target: 'BLOCK', id },
      );
    }
  }

  /** Edits a draft in place or queues a save for a saved event. A saved event's title is trimmed here. */
  change(id: string, patch: EventPatch): void {
    const draft = this.draftState();
    if (draft?.id === id) {
      this.draftState.set({ ...draft, ...patch, links: [...(patch.links ?? draft.links)] });
      return;
    }
    const current = this.events.events().find((event) => event.id === id);
    if (current) {
      const title = (patch.title ?? current.title).trim();
      this.editedIdsState.update((ids) => new Set(ids).add(id));
      this.saver.request(current, { ...current, ...patch, title });
    }
  }

  /** Links the item; a draft with a blank title takes the item's title. */
  addLink(id: string, item: LinearItem): void {
    const links = this.linksOf(id);
    if (!links) return;
    const next = addLink(links, item.link);
    if (next === links) return;
    const draft = this.draftState();
    this.change(id, {
      links: [...next],
      ...(draft?.id === id && { title: titleForNewLink(draft.title, item.title) }),
    });
  }

  removeLink(id: string, link: EventLink): void {
    const links = this.linksOf(id);
    if (links) this.change(id, { links: [...removeLink(links, link)] });
  }

  /** Shows the day of `startMs` and asks the grid to scroll its start into view. */
  revealEvent(startMs: number): void {
    this.state.reveal(localDayIso(startMs));
    this.scrollRequestState.set(startMs);
  }

  createDraft(startMs: number, endMs: number, origin: DraftOrigin): void {
    if (this.creating()) return;
    this.showDraft(
      {
        id: crypto.randomUUID(),
        title: '',
        type: DEFAULT_TYPE,
        ...isoTimes({ startMs, endMs }),
        links: [],
      },
      origin,
    );
  }

  restoreDraft(snapshot: DraftSnapshot): void {
    if (this.creating()) return;
    this.showDraft(snapshot.draft, snapshot.origin);
  }

  /** The toolbar's New event: a draft in the next free slot. */
  createFromSlot(): void {
    if (this.slotRequested || this.creating()) return;
    this.requestClose('REPLACED');
    this.slotRequested = true;
    this.api
      .freeSlot(DEFAULT_EVENT_MINUTES)
      .pipe(finalize(() => (this.slotRequested = false)))
      .subscribe({
        next: (slot) => {
          if (slot) this.createDraft(Date.parse(slot.start), Date.parse(slot.end), 'TOOLBAR');
          else {
            this.toast.show({
              title: this.language.t('editor.noFreeSlot'),
              tone: 'warning',
              action: {
                label: this.language.t('calendar.retry'),
                run: () => this.createFromSlot(),
              },
            });
          }
        },
        error: () =>
          this.toast.show({ title: this.language.t('editor.slotFailed'), tone: 'danger' }),
      });
  }

  /** Saves the draft; while it runs every close request is ignored. */
  create(): void {
    const draft = this.draftState();
    if (!draft || this.creating() || draft.title.trim() === '') return;
    this.flushPopover?.();
    const flushed = this.draftState() ?? draft;
    this.creating.set(true);
    this.saver.create({ ...flushed, title: flushed.title.trim() }).subscribe({
      next: (saved) => {
        this.creating.set(false);
        this.draftState.set(null);
        this.popoverIdState.set(null);
        this.focusRequest.set({ target: 'BLOCK', id: saved.id });
      },
      error: () => {
        this.creating.set(false);
        this.toast.show({ title: this.language.t('editor.createFailed'), tone: 'danger' });
      },
    });
  }

  requestDelete(id: string): void {
    this.deleteTargetState.set(id);
  }

  cancelDelete(): void {
    this.deleteTargetState.set(null);
  }

  confirmDelete(): void {
    const id = this.deleteTargetState();
    if (id === null || this.deleting) return;
    this.deleting = true;
    this.saver.delete(id).subscribe((removed) => {
      this.deleting = false;
      this.deleteTargetState.set(null);
      if (!removed) return;
      // No flush: a pending title edit of a deleted event must not queue a save.
      if (this.popoverIdState() === id) this.popoverIdState.set(null);
      this.focusRequest.set({ target: 'GRID' });
    });
  }

  private linksOf(id: string): readonly EventLink[] | undefined {
    const draft = this.draftState();
    return draft?.id === id ? draft.links : this.events.events().find((e) => e.id === id)?.links;
  }

  private showDraft(draft: EventDraft, origin: DraftOrigin): void {
    this.requestClose('REPLACED');
    this.draftOrigin = origin;
    this.draftState.set(draft);
    this.revealEvent(Date.parse(draft.start));
    this.popoverIdState.set(draft.id);
  }

  private offerUndo(snapshot: DraftSnapshot): void {
    this.toast.show({
      title: this.language.t('editor.draftDiscarded'),
      action: { label: this.language.t('editor.undo'), run: () => this.restoreDraft(snapshot) },
    });
  }
}
