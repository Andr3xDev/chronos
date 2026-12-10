import { BlockColor, BlockSettings } from '../../block-style/block-style.model';
import { CalendarEvent } from '../events/event.model';

/** An event with a link takes the linked color whatever its type. */
export const blockColor = (
  event: Pick<CalendarEvent, 'type' | 'links'>,
  settings: BlockSettings,
): BlockColor =>
  event.links.length > 0 ? settings.linkedColor : settings.eventTypes[event.type].color;
