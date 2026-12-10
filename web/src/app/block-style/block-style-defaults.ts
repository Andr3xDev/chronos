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
  'info',
  'category-yellow',
  'category-purple',
  'category-pink',
  'neutral',
];

export const LABEL_EXCLUDED_COLORS: readonly BlockColor[] = ['accent', 'info'];
