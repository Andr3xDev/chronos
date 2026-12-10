import { LinearItem, Priority } from '../linear-item.model';

export type SortKey =
  'DUE' | 'PRIORITY_HIGH_FIRST' | 'PRIORITY_LOW_FIRST' | 'EFFORT_ASC' | 'EFFORT_DESC';

export const SORT_KEYS: readonly SortKey[] = [
  'DUE',
  'PRIORITY_HIGH_FIRST',
  'PRIORITY_LOW_FIRST',
  'EFFORT_ASC',
  'EFFORT_DESC',
];

const PRIORITY_RANK: Record<Exclude<Priority, 'NONE'>, number> = {
  URGENT: 1,
  HIGH: 2,
  MEDIUM: 3,
  LOW: 4,
};

/** Dates are ISO strings, so they compare as text; no date sorts after every date. */
const compareDue = (a: LinearItem, b: LinearItem): number => {
  if (a.dueDate === b.dueDate) return 0;
  if (a.dueDate === null) return 1;
  if (b.dueDate === null) return -1;
  return a.dueDate < b.dueDate ? -1 : 1;
};

/** Priority `NONE` is last whichever way the rest is ordered. */
const comparePriority =
  (highFirst: boolean) =>
  (a: LinearItem, b: LinearItem): number => {
    if (a.priority === b.priority) return 0;
    if (a.priority === 'NONE') return 1;
    if (b.priority === 'NONE') return -1;
    const difference = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    return highFirst ? difference : -difference;
  };

const effort = (item: LinearItem): number => item.estimate ?? 0;

const PRIMARY_COMPARATORS: Record<SortKey, (a: LinearItem, b: LinearItem) => number> = {
  DUE: compareDue,
  PRIORITY_HIGH_FIRST: comparePriority(true),
  PRIORITY_LOW_FIRST: comparePriority(false),
  EFFORT_ASC: (a, b) => effort(a) - effort(b),
  EFFORT_DESC: (a, b) => effort(b) - effort(a),
};

/** A new array; ties fall back to the due date, then the title in the app locale. */
export function sortItems(
  items: readonly LinearItem[],
  key: SortKey,
  locale: string,
): LinearItem[] {
  const primary = PRIMARY_COMPARATORS[key];
  return [...items].sort(
    (a, b) => primary(a, b) || compareDue(a, b) || a.title.localeCompare(b.title, locale),
  );
}
