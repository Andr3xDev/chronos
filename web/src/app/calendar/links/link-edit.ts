import { EventLink, clampTitle } from '../events/event.model';
import { linkKey } from '../../linear/link-key';

/** Returns the same array when the kind and id are already linked. */
export function addLink(links: readonly EventLink[], link: EventLink): readonly EventLink[] {
  const key = linkKey(link);
  return links.some((existing) => linkKey(existing) === key) ? links : [...links, link];
}

export const removeLink = (links: readonly EventLink[], link: EventLink): readonly EventLink[] =>
  links.filter((existing) => linkKey(existing) !== linkKey(link));

/** A blank title takes the item's; a title the user set stays. */
export const titleForNewLink = (currentTitle: string, itemTitle: string): string =>
  currentTitle.trim() === '' ? clampTitle(itemTitle) : currentTitle;
