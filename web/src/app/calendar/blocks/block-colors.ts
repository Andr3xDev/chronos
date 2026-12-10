import { CalendarEvent } from '../events/event.model';

export type BlockColor = 'neutral' | 'category-purple' | 'accent';

/** Client defaults for when settings are not configured; mirrors the API's `Settings.defaults()`. */
export const DEFAULT_BLOCK_COLORS = {
  EVENT: 'neutral',
  MEETING: 'category-purple',
  LINKED: 'accent',
} as const satisfies Record<string, BlockColor>;

/** An event with a link takes the linked color whatever its type. */
export const blockColor = (event: Pick<CalendarEvent, 'type' | 'links'>): BlockColor =>
  event.links.length > 0 ? DEFAULT_BLOCK_COLORS.LINKED : DEFAULT_BLOCK_COLORS[event.type];
