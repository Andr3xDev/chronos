import { LinearItem } from '../../linear/linear-item.model';
import { EventLink } from '../events/event.model';
import { linkKey } from '../../linear/link-key';

export type LinkRowState = 'FOUND' | 'LOADING' | 'ERROR' | 'UNAVAILABLE';

export interface LinkRow {
  readonly link: EventLink;
  readonly key: string;
  readonly state: LinkRowState;
  readonly item?: LinearItem;
}

export interface LookupView {
  /** Keys the by-id request was made for. */
  readonly targets: ReadonlySet<string>;
  readonly state: 'IDLE' | 'LOADING' | 'ERROR' | 'READY';
  /** The panel answered: a key outside the targets will never be looked up. */
  readonly answered: boolean;
  readonly itemsByKey: ReadonlyMap<string, LinearItem>;
}

/** A found item wins in the order session map, panel, lookup; a link found once never goes back. */
export function buildRows(
  links: readonly EventLink[],
  resolvedByKey: ReadonlyMap<string, LinearItem>,
  panelByKey: ReadonlyMap<string, LinearItem>,
  lookup: LookupView,
): LinkRow[] {
  return links.map((link) => {
    const key = linkKey(link);
    const item = resolvedByKey.get(key) ?? panelByKey.get(key) ?? lookup.itemsByKey.get(key);
    if (item) return { link, key, state: 'FOUND', item };
    if (lookup.targets.has(key)) {
      if (lookup.state === 'ERROR') return { link, key, state: 'ERROR' };
      if (lookup.state === 'READY') return { link, key, state: 'UNAVAILABLE' };
    } else if (lookup.answered) {
      return { link, key, state: 'UNAVAILABLE' };
    }
    return { link, key, state: 'LOADING' };
  });
}

/** Adds the found item of each link; an entry is never replaced or removed. Same map when nothing is added. */
export function mergeResolved(
  previous: ReadonlyMap<string, LinearItem>,
  links: readonly EventLink[],
  panelByKey: ReadonlyMap<string, LinearItem>,
  lookupItemsByKey: ReadonlyMap<string, LinearItem>,
): ReadonlyMap<string, LinearItem> {
  let next: Map<string, LinearItem> | null = null;
  for (const link of links) {
    const key = linkKey(link);
    const found = panelByKey.get(key) ?? lookupItemsByKey.get(key);
    if (found && !previous.has(key) && !next?.has(key)) {
      next ??= new Map(previous);
      next.set(key, found);
    }
  }
  return next ?? previous;
}
