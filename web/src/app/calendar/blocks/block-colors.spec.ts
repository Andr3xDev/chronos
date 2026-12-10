import { describe, expect, it } from 'vitest';
import { DEFAULT_BLOCK_SETTINGS } from '../../block-style/block-style-defaults';
import { BlockSettings } from '../../block-style/block-style.model';
import { blockColor } from './block-colors';

const link = { provider: 'LINEAR', kind: 'ISSUE', externalId: 'x' } as const;

const saved: BlockSettings = {
  ...DEFAULT_BLOCK_SETTINGS,
  eventTypes: {
    EVENT: { color: 'category-yellow', customName: null },
    MEETING: { color: 'category-pink', customName: null },
  },
  linkedColor: 'info',
};

describe('blockColor', () => {
  it('colors an unlinked event by type from the defaults', () => {
    expect(blockColor({ type: 'EVENT', links: [] }, DEFAULT_BLOCK_SETTINGS)).toBe('neutral');
    expect(blockColor({ type: 'MEETING', links: [] }, DEFAULT_BLOCK_SETTINGS)).toBe(
      'category-purple',
    );
  });

  it('reads the saved colors', () => {
    expect(blockColor({ type: 'EVENT', links: [] }, saved)).toBe('category-yellow');
    expect(blockColor({ type: 'MEETING', links: [] }, saved)).toBe('category-pink');
  });

  it('lets a link win over the type', () => {
    expect(blockColor({ type: 'MEETING', links: [link] }, DEFAULT_BLOCK_SETTINGS)).toBe('accent');
    expect(blockColor({ type: 'MEETING', links: [link] }, saved)).toBe('info');
  });
});
