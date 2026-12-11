import { EventType } from '../calendar/events/event.model';

/** The design tokens the API stores; the surface is `var(--<token>-surface)`. */
export type BlockColor =
  | 'accent'
  | 'accent-secondary'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'category-yellow'
  | 'category-purple'
  | 'category-pink'
  | 'neutral';

/** Labels never use the colors that carry a state meaning. */
export type LabelColor = Exclude<BlockColor, 'accent' | 'info' | 'success' | 'warning' | 'danger'>;

/** The API rejects a longer custom name with a 400. */
export const MAX_TYPE_NAME_LENGTH = 40;

export interface TypeStyle {
  readonly color: BlockColor;
  /** `null` means "use the default name". */
  readonly customName: string | null;
}

/** The settings document as `GET` and `PUT /api/settings` carry it. */
export interface BlockSettings {
  readonly eventTypes: Readonly<Record<EventType, TypeStyle>>;
  readonly linkedColor: BlockColor;
  readonly labelColors: Readonly<Record<string, LabelColor>>;
}
