import { BlockColor, BlockSettings, LabelColor } from './block-style.model';

/** Mirrors the API's `Settings.defaults()`; used until the saved document loads or when it fails. */
export const DEFAULT_BLOCK_SETTINGS: BlockSettings = {
  eventTypes: {
    EVENT: { color: 'neutral', customName: null },
    MEETING: { color: 'category-purple', customName: null },
  },
  linkedColor: 'accent',
  labelColors: {},
};

export const DEFAULT_LABEL_COLOR: LabelColor = 'neutral';

/** In the order the menus list them. */
export const PALETTE: readonly BlockColor[] = [
  'accent',
  'accent-secondary',
  'info',
  'success',
  'warning',
  'danger',
  'category-yellow',
  'category-purple',
  'category-pink',
  'neutral',
];

export const LABEL_EXCLUDED_COLORS: readonly BlockColor[] = [
  'accent',
  'info',
  'success',
  'warning',
  'danger',
];

export const colorSurface = (color: BlockColor): string => `var(--${color}-surface)`;

/** The solid color that marks this color on a surface (icons); `neutral` has no hue of its own. */
export const colorMark = (color: BlockColor): string =>
  color === 'neutral' ? 'var(--text-secondary)' : `var(--${color})`;
