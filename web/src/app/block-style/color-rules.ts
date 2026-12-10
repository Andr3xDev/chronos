import { EventType } from '../calendar/events/event.model';
import { DEFAULT_LABEL_COLOR, LABEL_EXCLUDED_COLORS, PALETTE } from './block-style-defaults';
import { BlockColor, BlockSettings, LabelColor } from './block-style.model';

const OTHER_TYPE: Record<EventType, EventType> = { EVENT: 'MEETING', MEETING: 'EVENT' };

const isLabelColor = (color: BlockColor): color is LabelColor =>
  !LABEL_EXCLUDED_COLORS.includes(color);

/** Excludes only the other controls' colors, so the control's own color always stays in its list. */
export const typeColorOptions = (settings: BlockSettings, type: EventType): BlockColor[] =>
  PALETTE.filter(
    (color) =>
      color !== settings.eventTypes[OTHER_TYPE[type]].color && color !== settings.linkedColor,
  );

export const linkedColorOptions = (settings: BlockSettings): BlockColor[] =>
  PALETTE.filter(
    (color) =>
      color !== settings.eventTypes.EVENT.color && color !== settings.eventTypes.MEETING.color,
  );

export const labelColorOptions = (): LabelColor[] => PALETTE.filter(isLabelColor);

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
