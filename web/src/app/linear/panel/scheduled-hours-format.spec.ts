import { describe, expect, it } from 'vitest';
import { formatHours } from './scheduled-hours-format';

describe('formatHours', () => {
  it('shows whole and fractional hours in English', () => {
    expect([2, 2.5, 0.25].map((hours) => formatHours(hours, 'EN'))).toEqual([
      '2 h',
      '2.5 h',
      '0.25 h',
    ]);
  });

  it('uses the Spanish decimal comma', () => {
    expect([2, 2.5, 0.25].map((hours) => formatHours(hours, 'ES'))).toEqual([
      '2 h',
      '2,5 h',
      '0,25 h',
    ]);
  });
});
