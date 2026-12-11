import { LinearItemLink } from './linear-item.model';

const KEY_SEPARATOR = ':';

type LinkId = Pick<LinearItemLink, 'kind' | 'externalId'>;

/** Id alone is never a key: the same id may exist under two kinds. */
export const linkKey = (link: LinkId): string => `${link.kind}${KEY_SEPARATOR}${link.externalId}`;
