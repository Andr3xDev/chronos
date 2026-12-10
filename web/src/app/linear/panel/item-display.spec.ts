import { describe, expect, it } from 'vitest';
import { dueState, formatPoints, formatShortDate, labelSummary, showEffort } from './item-display';

const TODAY = '2026-12-09';

describe('dueState', () => {
  it('is none without a due date', () => {
    expect(dueState(null, TODAY)).toBe('NONE');
  });

  it('is not overdue on the day itself', () => {
    expect(dueState(TODAY, TODAY)).toBe('UPCOMING');
  });

  it('is overdue once the date is past', () => {
    expect(dueState('2026-12-08', TODAY)).toBe('OVERDUE');
  });
});

describe('labelSummary', () => {
  it('shows the first label and counts the rest', () => {
    const labels = ['api', 'bug', 'ui'].map((name) => ({ id: name, name }));
    expect(labelSummary(labels)).toEqual({ first: 'api', remaining: 2 });
  });

  it('has no remainder for one label or none', () => {
    expect(labelSummary([{ id: 'a', name: 'api' }])).toEqual({ first: 'api', remaining: 0 });
    expect(labelSummary([])).toEqual({ first: null, remaining: 0 });
  });
});

describe('showEffort', () => {
  it('hides effort at 0 and without an estimate', () => {
    expect(showEffort(0)).toBe(false);
    expect(showEffort(null)).toBe(false);
    expect(showEffort(3)).toBe(true);
  });
});

describe('formatPoints', () => {
  it('uses the singular only for exactly 1', () => {
    expect(formatPoints(1, 'EN')).toBe('1 pt');
    expect(formatPoints(2, 'EN')).toBe('2 pts');
  });

  it('uses the locale decimal separator', () => {
    expect(formatPoints(2.5, 'ES')).toBe('2,5 pts');
  });
});

describe('formatShortDate', () => {
  it('omits the year in the current year', () => {
    expect(formatShortDate('2026-03-05', TODAY, 'EN')).toBe('Mar 5');
    expect(formatShortDate('2026-03-05', TODAY, 'ES')).toBe('5 mar');
  });

  it('adds the year in another year', () => {
    expect(formatShortDate('2027-03-05', TODAY, 'EN')).toBe('Mar 5, 2027');
    expect(formatShortDate('2027-03-05', TODAY, 'ES')).toBe('5 mar 2027');
  });
});
