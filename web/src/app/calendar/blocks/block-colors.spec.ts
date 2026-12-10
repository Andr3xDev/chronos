import { describe, expect, it } from 'vitest';
import { blockColor } from './block-colors';

const link = { provider: 'LINEAR', kind: 'ISSUE', externalId: 'x' } as const;

describe('blockColor', () => {
  it('colors an unlinked event by type', () => {
    expect(blockColor({ type: 'EVENT', links: [] })).toBe('neutral');
    expect(blockColor({ type: 'MEETING', links: [] })).toBe('category-purple');
  });

  it('lets a link win over the type', () => {
    expect(blockColor({ type: 'MEETING', links: [link] })).toBe('accent');
  });
});
