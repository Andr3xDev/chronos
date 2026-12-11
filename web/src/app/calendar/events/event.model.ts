import { LinkKind } from '../../linear/linear-item.model';

export type EventType = 'EVENT' | 'MEETING';

/** The API rejects a longer title with a 400. */
export const MAX_TITLE_LENGTH = 200;

const HIGH_SURROGATE_MIN = 0xd800;
const HIGH_SURROGATE_MAX = 0xdbff;

/** Cuts to `MAX_TITLE_LENGTH` without leaving half of a surrogate pair at the end. */
export function clampTitle(title: string): string {
  const cut = title.slice(0, MAX_TITLE_LENGTH);
  const last = cut.charCodeAt(cut.length - 1);
  return last >= HIGH_SURROGATE_MIN && last <= HIGH_SURROGATE_MAX ? cut.slice(0, -1) : cut;
}

export interface EventLink {
  readonly provider: 'LINEAR';
  readonly kind: LinkKind;
  readonly externalId: string;
}

/** An event as the API returns it; `start` and `end` are ISO instants. */
export interface CalendarEvent {
  readonly id: string;
  readonly title: string;
  readonly type: EventType;
  readonly start: string;
  readonly end: string;
  readonly source: 'CHRONOS';
  readonly links: readonly EventLink[];
}

export interface ReplaceEventBody {
  readonly title: string;
  readonly type: EventType;
  readonly start: string;
  readonly end: string;
  readonly links: readonly EventLink[];
}

/** A free interval the API found; UTC ISO instants. */
export interface FreeSlot {
  readonly start: string;
  readonly end: string;
}

export interface CreateEventBody extends ReplaceEventBody {
  readonly id: string;
}
