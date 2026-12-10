import { describe, expect, it } from 'vitest';
import { RETURN_DEDUPE_MS, shouldRefetchOnReturn } from './return-trigger';

describe('shouldRefetchOnReturn', () => {
  it('refetches on the first return', () => {
    expect(shouldRefetchOnReturn(false, 5000, null)).toBe(true);
  });

  it('skips a second event of the same return', () => {
    expect(shouldRefetchOnReturn(false, 5000 + RETURN_DEDUPE_MS - 1, 5000)).toBe(false);
  });

  it('refetches again once the dedupe window has passed', () => {
    expect(shouldRefetchOnReturn(false, 5000 + RETURN_DEDUPE_MS, 5000)).toBe(true);
  });

  it('never refetches while the tab is hidden', () => {
    expect(shouldRefetchOnReturn(true, 5000, null)).toBe(false);
  });
});
