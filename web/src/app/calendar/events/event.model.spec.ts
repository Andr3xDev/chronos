import { describe, expect, it } from 'vitest';
import { MAX_TITLE_LENGTH, clampTitle } from './event.model';

describe('clampTitle', () => {
  it('keeps a title that fits', () => {
    expect(clampTitle('Fix login')).toBe('Fix login');
  });

  it('cuts to the maximum length', () => {
    expect(clampTitle('a'.repeat(MAX_TITLE_LENGTH + 5))).toHaveLength(MAX_TITLE_LENGTH);
  });

  it('drops a surrogate pair split by the cut', () => {
    const title = 'a'.repeat(MAX_TITLE_LENGTH - 1) + '😀';
    expect(clampTitle(title)).toBe('a'.repeat(MAX_TITLE_LENGTH - 1));
  });
});
