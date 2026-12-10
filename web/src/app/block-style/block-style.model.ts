import { EventType } from '../calendar/events/event.model';

/** The design tokens the API stores; the surface is `var(--<token>-surface)`. */
export type BlockColor =
  'accent' | 'info' | 'category-yellow' | 'category-purple' | 'category-pink' | 'neutral';

/** Labels never use the two state colors. */
export type LabelColor = Exclude<BlockColor, 'accent' | 'info'>;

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
