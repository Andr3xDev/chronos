import { EventLink } from '../events/event.model';
import { hasDraftContent } from './draft-content';

const LINK: EventLink = { provider: 'LINEAR', kind: 'ISSUE', externalId: 'IO-1' };

describe('hasDraftContent', () => {
  it.each([
    ['blank', '', [], false],
    ['spaces only', '   ', [], false],
    ['title only', 'Plan', [], true],
    ['links only', '', [LINK], true],
    ['title and links', 'Plan', [LINK], true],
  ])('%s', (_name, title, links, expected) => {
    expect(hasDraftContent({ title, links })).toBe(expected);
  });
});
