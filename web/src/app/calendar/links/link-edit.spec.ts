import { describe, expect, it } from 'vitest';
import { EventLink } from '../events/event.model';
import { addLink, removeLink, titleForNewLink } from './link-edit';
import { linkKey, parseLinkKey } from '../../linear/link-key';

const link = (kind: EventLink['kind'], externalId: string): EventLink => ({
  provider: 'LINEAR',
  kind,
  externalId,
});

describe('linkKey', () => {
  it('round-trips an id that contains the separator', () => {
    const original = link('PROJECT', 'a:b');
    expect(parseLinkKey(linkKey(original))).toEqual(original);
  });

  it('rejects an unknown kind and an empty id', () => {
    expect(parseLinkKey('EPIC:1')).toBeNull();
    expect(parseLinkKey('ISSUE:')).toBeNull();
    expect(parseLinkKey('nothing')).toBeNull();
  });
});

describe('addLink', () => {
  it('returns the same array for a duplicate kind and id', () => {
    const links = [link('ISSUE', 'x')];
    expect(addLink(links, link('ISSUE', 'x'))).toBe(links);
  });

  it('adds the same id under another kind', () => {
    expect(addLink([link('ISSUE', 'x')], link('PROJECT', 'x'))).toHaveLength(2);
  });
});

describe('removeLink', () => {
  it('removes only the matching kind and id', () => {
    const links = [link('ISSUE', 'x'), link('PROJECT', 'x')];
    expect(removeLink(links, link('ISSUE', 'x'))).toEqual([link('PROJECT', 'x')]);
  });
});

describe('titleForNewLink', () => {
  it('takes the item title when the current one is blank', () => {
    expect(titleForNewLink('  ', 'Fix login')).toBe('Fix login');
  });

  it('keeps a title that is set', () => {
    expect(titleForNewLink('Standup', 'Fix login')).toBe('Standup');
  });
});
