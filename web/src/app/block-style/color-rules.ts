import { EventType } from '../calendar/events/event.model';
import { DEFAULT_LABEL_COLOR, LABEL_EXCLUDED_COLORS } from './block-style-defaults';
import { BlockColor, BlockSettings, LabelColor } from './block-style.model';

const OTHER_TYPE: Record<EventType, EventType> = { EVENT: 'MEETING', MEETING: 'EVENT' };

/** Why a color cannot be picked: another control already shows it, or it means a state. */
export type ColorBlocker =
  { readonly kind: 'TAKEN'; readonly owner: EventType | 'LINKED' } | { readonly kind: 'STATUS' };

/** Every swatch row lists the whole palette; a blocker disables a color and says why. */
export type ColorBlockerOf = (color: BlockColor) => ColorBlocker | null;

const takenBy =
  (owners: readonly { readonly owner: EventType | 'LINKED'; readonly color: BlockColor }[]) =>
  (color: BlockColor): ColorBlocker | null => {
    const taken = owners.find((candidate) => candidate.color === color);
    return taken ? { kind: 'TAKEN', owner: taken.owner } : null;
  };

/** Blocks only the other controls' colors, so the control's own color is never blocked. */
export const typeColorBlocker = (settings: BlockSettings, type: EventType): ColorBlockerOf => {
  const other = OTHER_TYPE[type];
  return takenBy([
    { owner: other, color: settings.eventTypes[other].color },
    { owner: 'LINKED', color: settings.linkedColor },
  ]);
};

export const linkedColorBlocker = (settings: BlockSettings): ColorBlockerOf =>
  takenBy([
    { owner: 'EVENT', color: settings.eventTypes.EVENT.color },
    { owner: 'MEETING', color: settings.eventTypes.MEETING.color },
  ]);

export const isLabelColor = (color: BlockColor): color is LabelColor =>
  !LABEL_EXCLUDED_COLORS.includes(color);

export const labelColorBlocker: ColorBlockerOf = (color) =>
  isLabelColor(color) ? null : { kind: 'STATUS' };

export const labelColor = (
  settings: Pick<BlockSettings, 'labelColors'>,
  labelId: string,
): LabelColor => settings.labelColors[labelId] ?? DEFAULT_LABEL_COLOR;

/** Trims; an empty name means "no custom name". */
export const normalizeTypeName = (text: string): string | null => text.trim() || null;

export const withTypeColor = (
  settings: BlockSettings,
  type: EventType,
  color: BlockColor,
): BlockSettings =>
  settings.eventTypes[type].color === color
    ? settings
    : {
        ...settings,
        eventTypes: { ...settings.eventTypes, [type]: { ...settings.eventTypes[type], color } },
      };

export const withTypeName = (
  settings: BlockSettings,
  type: EventType,
  text: string,
): BlockSettings => {
  const customName = normalizeTypeName(text);
  return settings.eventTypes[type].customName === customName
    ? settings
    : {
        ...settings,
        eventTypes: {
          ...settings.eventTypes,
          [type]: { ...settings.eventTypes[type], customName },
        },
      };
};

export const withLinkedColor = (settings: BlockSettings, color: BlockColor): BlockSettings =>
  settings.linkedColor === color ? settings : { ...settings, linkedColor: color };

/** Picking the color a label already shows saves nothing, so "no saved color" stays the minimal document. */
export const withLabelColor = (
  settings: BlockSettings,
  labelId: string,
  color: LabelColor,
): BlockSettings =>
  labelColor(settings, labelId) === color
    ? settings
    : { ...settings, labelColors: { ...settings.labelColors, [labelId]: color } };
