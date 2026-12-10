import { CalendarEvent, EventLink, EventType } from '../events/event.model';

export interface EventDraft {
  readonly id: string;
  readonly title: string;
  readonly type: EventType;
  readonly start: string;
  readonly end: string;
  readonly links: EventLink[];
}

/** An event as the grid renders it; only the draft entry carries `draft`. */
export type DisplayedEvent = CalendarEvent & { draft?: true };

/** The one discard rule: a draft with a title or links is worth an Undo. */
export const hasDraftContent = (draft: Pick<EventDraft, 'title' | 'links'>): boolean =>
  draft.title.trim() !== '' || draft.links.length > 0;
