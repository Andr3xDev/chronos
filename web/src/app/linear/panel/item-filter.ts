import { LinearItem, LinkKind } from '../linear-item.model';

export type FilterDimension = 'ASSIGNEE' | 'LABEL' | 'PROJECT' | 'INITIATIVE';

export const DIMENSIONS_BY_KIND: Record<LinkKind, readonly FilterDimension[]> = {
  ISSUE: ['ASSIGNEE', 'LABEL', 'PROJECT', 'INITIATIVE'],
  PROJECT: ['LABEL', 'INITIATIVE'],
  INITIATIVE: [],
};

/** Every value an item has for a dimension; labels and initiatives can have several. */
function valuesOf(item: LinearItem, dimension: FilterDimension): readonly string[] {
  switch (dimension) {
    case 'ASSIGNEE':
      return item.assignee ? [item.assignee] : [];
    case 'PROJECT':
      return item.project ? [item.project] : [];
    case 'LABEL':
      return item.labels.map((label) => label.name);
    case 'INITIATIVE':
      return item.initiatives;
  }
}

/** The distinct values the items have for a dimension, sorted in the app locale. */
export function filterValues(
  items: readonly LinearItem[],
  dimension: FilterDimension,
  locale: string,
): string[] {
  const distinct = new Set(items.flatMap((item) => valuesOf(item, dimension)));
  return [...distinct].sort((a, b) => a.localeCompare(b, locale));
}

export const matchesFilter = (
  item: LinearItem,
  dimension: FilterDimension,
  value: string,
): boolean => valuesOf(item, dimension).includes(value);

/** No dimension or no value means no filter. */
export function applyFilter(
  items: readonly LinearItem[],
  dimension: FilterDimension | null,
  value: string | null,
): readonly LinearItem[] {
  if (dimension === null || value === null) return items;
  return items.filter((item) => matchesFilter(item, dimension, value));
}
