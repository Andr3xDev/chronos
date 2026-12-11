import { DEFAULT_BLOCK_SETTINGS, PALETTE } from './block-style-defaults';
import { BlockSettings } from './block-style.model';
import {
  ColorBlockerOf,
  labelColor,
  labelColorBlocker,
  linkedColorBlocker,
  normalizeTypeName,
  typeColorBlocker,
  withLabelColor,
  withLinkedColor,
  withTypeColor,
  withTypeName,
} from './color-rules';

describe('color rules', () => {
  const blockedColors = (blocker: ColorBlockerOf) =>
    PALETTE.flatMap((color) => {
      const reason = blocker(color);
      return reason ? [[color, reason] as const] : [];
    });

  describe('blockers', () => {
    it('blocks for Event the Meeting and linked colors, naming their owners', () => {
      const settings = withTypeColor(DEFAULT_BLOCK_SETTINGS, 'EVENT', 'category-yellow');

      expect(blockedColors(typeColorBlocker(settings, 'EVENT'))).toEqual([
        ['accent', { kind: 'TAKEN', owner: 'LINKED' }],
        ['category-purple', { kind: 'TAKEN', owner: 'MEETING' }],
      ]);
    });

    it('never blocks the own color of a type', () => {
      expect(typeColorBlocker(DEFAULT_BLOCK_SETTINGS, 'EVENT')('neutral')).toBeNull();
      expect(typeColorBlocker(DEFAULT_BLOCK_SETTINGS, 'MEETING')('category-purple')).toBeNull();
    });

    it('blocks for linked blocks the two type colors', () => {
      expect(blockedColors(linkedColorBlocker(DEFAULT_BLOCK_SETTINGS))).toEqual([
        ['category-purple', { kind: 'TAKEN', owner: 'MEETING' }],
        ['neutral', { kind: 'TAKEN', owner: 'EVENT' }],
      ]);
    });

    it('blocks for labels the colors with a state meaning', () => {
      expect(blockedColors(labelColorBlocker).map(([color]) => color)).toEqual([
        'accent',
        'info',
        'success',
        'warning',
        'danger',
      ]);
    });

    it('lets a label share a type color', () => {
      expect(labelColorBlocker(DEFAULT_BLOCK_SETTINGS.eventTypes.EVENT.color)).toBeNull();
    });
  });

  describe('labelColor', () => {
    it('falls back to gray without a saved color', () => {
      expect(labelColor(DEFAULT_BLOCK_SETTINGS, 'lbl-1')).toBe('neutral');
    });

    it('reads the saved color', () => {
      const settings: BlockSettings = {
        ...DEFAULT_BLOCK_SETTINGS,
        labelColors: { 'lbl-1': 'category-pink' },
      };

      expect(labelColor(settings, 'lbl-1')).toBe('category-pink');
    });
  });

  describe('with* edits', () => {
    it('return the same reference when nothing changes', () => {
      const s = DEFAULT_BLOCK_SETTINGS;

      expect(withTypeColor(s, 'EVENT', 'neutral')).toBe(s);
      expect(withTypeName(s, 'EVENT', '   ')).toBe(s);
      expect(withLinkedColor(s, 'accent')).toBe(s);
      expect(withLabelColor(s, 'lbl-1', 'neutral')).toBe(s);
    });

    it('treats gray on a label with no saved entry as a no-op, but stores gray after another color', () => {
      const pink = withLabelColor(DEFAULT_BLOCK_SETTINGS, 'lbl-1', 'category-pink');
      const gray = withLabelColor(pink, 'lbl-1', 'neutral');

      expect(pink.labelColors).toEqual({ 'lbl-1': 'category-pink' });
      expect(gray.labelColors).toEqual({ 'lbl-1': 'neutral' });
    });

    it('change only the targeted value', () => {
      const renamed = withTypeName(DEFAULT_BLOCK_SETTINGS, 'MEETING', '  Sync ');

      expect(renamed.eventTypes.MEETING).toEqual({ color: 'category-purple', customName: 'Sync' });
      expect(renamed.eventTypes.EVENT).toBe(DEFAULT_BLOCK_SETTINGS.eventTypes.EVENT);
      expect(withTypeName(renamed, 'MEETING', '').eventTypes.MEETING.customName).toBeNull();
    });
  });

  describe('normalizeTypeName', () => {
    it('trims, and maps empty or whitespace to null', () => {
      expect(normalizeTypeName('  Focus  ')).toBe('Focus');
      expect(normalizeTypeName('')).toBeNull();
      expect(normalizeTypeName('   ')).toBeNull();
    });
  });
});
