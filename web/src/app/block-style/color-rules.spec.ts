import { DEFAULT_BLOCK_SETTINGS } from './block-style-defaults';
import { BlockSettings } from './block-style.model';
import {
  labelColor,
  labelColorOptions,
  linkedColorOptions,
  normalizeTypeName,
  typeColorOptions,
  withLabelColor,
  withLinkedColor,
  withTypeColor,
  withTypeName,
} from './color-rules';

describe('color rules', () => {
  describe('options', () => {
    it('offers Event everything but the Meeting and linked colors, keeping its own', () => {
      const settings = withTypeColor(DEFAULT_BLOCK_SETTINGS, 'EVENT', 'category-yellow');

      expect(typeColorOptions(settings, 'EVENT')).toEqual([
        'accent-secondary',
        'info',
        'success',
        'warning',
        'danger',
        'category-yellow',
        'category-pink',
        'neutral',
      ]);
    });

    it('keeps the own color for a type whose color would otherwise clash', () => {
      expect(typeColorOptions(DEFAULT_BLOCK_SETTINGS, 'EVENT')).toContain('neutral');
      expect(typeColorOptions(DEFAULT_BLOCK_SETTINGS, 'MEETING')).toContain('category-purple');
    });

    it('offers linked blocks everything but the two type colors', () => {
      expect(linkedColorOptions(DEFAULT_BLOCK_SETTINGS)).toEqual([
        'accent',
        'accent-secondary',
        'info',
        'success',
        'warning',
        'danger',
        'category-yellow',
        'category-pink',
      ]);
    });

    it('offers labels only the colors without a state meaning', () => {
      expect(labelColorOptions()).toEqual([
        'accent-secondary',
        'category-yellow',
        'category-purple',
        'category-pink',
        'neutral',
      ]);
    });

    it('lets a label share a type color', () => {
      expect(labelColorOptions()).toContain(DEFAULT_BLOCK_SETTINGS.eventTypes.EVENT.color);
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
