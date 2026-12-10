import { LinearItemLink, LinkKind } from './linear-item.model';

const KEY_SEPARATOR = ':';
const LINK_KINDS: readonly LinkKind[] = ['ISSUE', 'PROJECT', 'INITIATIVE'];

type LinkId = Pick<LinearItemLink, 'kind' | 'externalId'>;

/** Id alone is never a key: the same id may exist under two kinds. */
export const linkKey = (link: LinkId): string => `${link.kind}${KEY_SEPARATOR}${link.externalId}`;

/** Splits at the first separator; `null` when the kind is unknown or the id is empty. */
export function parseLinkKey(key: string): LinearItemLink | null {
  const at = key.indexOf(KEY_SEPARATOR);
  const kind = LINK_KINDS.find((candidate) => candidate === key.slice(0, at));
  const externalId = key.slice(at + 1);
  return at < 0 || !kind || externalId === '' ? null : { provider: 'LINEAR', kind, externalId };
}
