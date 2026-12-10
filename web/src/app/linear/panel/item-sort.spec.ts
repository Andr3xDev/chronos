import { describe, expect, it } from 'vitest';
import { LinearItem } from '../linear-item.model';
import { sortItems } from './item-sort';

const item = (title: string, overrides: Partial<LinearItem> = {}): LinearItem => ({
  link: { provider: 'LINEAR', kind: 'ISSUE', externalId: title },
  title,
  url: 'https://linear.app',
  statusName: 'Todo',
  statusCategory: 'TODO',
  priority: 'NONE',
  dueDate: null,
  estimate: null,
  assignee: null,
  project: null,
  labels: [],
  initiatives: [],
  ...overrides,
});

const titles = (items: LinearItem[]) => items.map((entry) => entry.title);

describe('sortItems', () => {
  it('orders by nearest due date with no date last', () => {
    const items = [
      item('mar5', { dueDate: '2026-03-05' }),
      item('none'),
      item('mar1', { dueDate: '2026-03-01' }),
    ];
    expect(titles(sortItems(items, 'DUE', 'en'))).toEqual(['mar1', 'mar5', 'none']);
  });

  it('orders effort high to low, counting no estimate as 0', () => {
    const items = [item('two', { estimate: 2 }), item('none'), item('five', { estimate: 5 })];
    expect(titles(sortItems(items, 'EFFORT_DESC', 'en'))).toEqual(['five', 'two', 'none']);
  });

  it('puts the item without estimate first when effort is low to high', () => {
    const items = [item('two', { estimate: 2 }), item('five', { estimate: 5 }), item('none')];
    expect(titles(sortItems(items, 'EFFORT_ASC', 'en'))[0]).toBe('none');
  });

  it('keeps priority none last in both directions', () => {
    const items = [
      item('none'),
      item('low', { priority: 'LOW' }),
      item('urgent', { priority: 'URGENT' }),
    ];
    expect(titles(sortItems(items, 'PRIORITY_HIGH_FIRST', 'en'))).toEqual([
      'urgent',
      'low',
      'none',
    ]);
    expect(titles(sortItems(items, 'PRIORITY_LOW_FIRST', 'en'))).toEqual(['low', 'urgent', 'none']);
  });

  it('breaks ties by due date, then by title in the given locale', () => {
    const items = [
      item('Zeta', { estimate: 1 }),
      item('Ánimo', { estimate: 1 }),
      item('Beta', { estimate: 1, dueDate: '2026-03-01' }),
      item('Alfa', { estimate: 1 }),
    ];
    expect(titles(sortItems(items, 'EFFORT_ASC', 'es'))).toEqual(['Beta', 'Alfa', 'Ánimo', 'Zeta']);
  });

  it('does not change the input array', () => {
    const items = [item('b', { dueDate: '2026-03-05' }), item('a', { dueDate: '2026-03-01' })];
    sortItems(items, 'DUE', 'en');
    expect(titles(items)).toEqual(['b', 'a']);
  });
});
