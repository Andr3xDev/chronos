import { describe, expect, it } from 'vitest';
import { LinearItem } from '../linear-item.model';
import { DIMENSIONS_BY_KIND, applyFilter, filterValues } from './item-filter';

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

const label = (name: string) => ({ id: name, name });
const titles = (items: readonly LinearItem[]) => items.map((entry) => entry.title);

describe('DIMENSIONS_BY_KIND', () => {
  it('offers four dimensions for issues, two for projects and none for initiatives', () => {
    expect(DIMENSIONS_BY_KIND.ISSUE).toHaveLength(4);
    expect(DIMENSIONS_BY_KIND.PROJECT).toEqual(['LABEL', 'INITIATIVE']);
    expect(DIMENSIONS_BY_KIND.INITIATIVE).toEqual([]);
  });
});

describe('filterValues', () => {
  it('lists distinct values sorted in the given locale', () => {
    const items = [
      item('a', { labels: [label('zeta'), label('Árbol')] }),
      item('b', { labels: [label('zeta'), label('beta')] }),
      item('c'),
    ];
    expect(filterValues(items, 'LABEL', 'es')).toEqual(['Árbol', 'beta', 'zeta']);
  });

  it('skips items with no assignee', () => {
    const items = [item('a', { assignee: 'Ana' }), item('b'), item('c', { assignee: 'Ana' })];
    expect(filterValues(items, 'ASSIGNEE', 'en')).toEqual(['Ana']);
  });
});

describe('applyFilter', () => {
  const items = [
    item('api', { labels: [label('api'), label('bug')], initiatives: ['Q1'] }),
    item('ui', { labels: [label('ui')], initiatives: ['Q1', 'Q2'] }),
    item('plain'),
  ];

  it('keeps items where any label matches', () => {
    expect(titles(applyFilter(items, 'LABEL', 'bug'))).toEqual(['api']);
  });

  it('keeps items where any initiative matches', () => {
    expect(titles(applyFilter(items, 'INITIATIVE', 'Q2'))).toEqual(['ui']);
  });

  it('does not filter without a dimension or a value', () => {
    expect(applyFilter(items, null, 'bug')).toBe(items);
    expect(applyFilter(items, 'LABEL', null)).toBe(items);
  });
});
