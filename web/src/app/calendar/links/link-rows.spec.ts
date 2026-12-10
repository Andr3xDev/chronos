import { describe, expect, it } from 'vitest';
import { LinearItem } from '../../linear/linear-item.model';
import { EventLink } from '../events/event.model';
import { LookupView, buildRows, mergeResolved } from './link-rows';

const link = (externalId: string): EventLink => ({ provider: 'LINEAR', kind: 'ISSUE', externalId });

const item = (externalId: string, title = externalId): LinearItem => ({
  link: link(externalId),
  title,
  url: '',
  statusName: 'Todo',
  statusCategory: 'TODO',
  priority: 'NONE',
  dueDate: null,
  estimate: null,
  assignee: null,
  project: null,
  labels: [],
  initiatives: [],
});

const mapOf = (...items: LinearItem[]): Map<string, LinearItem> =>
  new Map(items.map((found) => [`ISSUE:${found.link.externalId}`, found]));

const lookup = (
  state: LookupView['state'],
  targets: string[],
  ...found: LinearItem[]
): LookupView => ({
  targets: new Set(targets),
  state,
  answered: true,
  itemsByKey: mapOf(...found),
});

const NONE = mapOf();

describe('buildRows', () => {
  it('finds a closed item that only the lookup returned', () => {
    const [row] = buildRows([link('a')], NONE, NONE, lookup('READY', ['ISSUE:a'], item('a')));
    expect(row.state).toBe('FOUND');
  });

  it('is unavailable when the lookup is ready and the id is absent', () => {
    const [row] = buildRows([link('a')], NONE, NONE, lookup('READY', ['ISSUE:a']));
    expect(row.state).toBe('UNAVAILABLE');
  });

  it('never reads a failed lookup as unavailable', () => {
    const [row] = buildRows([link('a')], NONE, NONE, lookup('ERROR', ['ISSUE:a']));
    expect(row.state).toBe('ERROR');
  });

  it('loads while the lookup runs and when there is nothing to look up yet', () => {
    expect(buildRows([link('a')], NONE, NONE, lookup('LOADING', ['ISSUE:a']))[0].state).toBe(
      'LOADING',
    );
    const unanswered = { ...lookup('IDLE', []), answered: false };
    expect(buildRows([link('a')], NONE, NONE, unanswered)[0].state).toBe('LOADING');
  });

  it('is unavailable when the panel answered and the link was never a lookup target', () => {
    const [row] = buildRows([link('a')], NONE, NONE, lookup('IDLE', []));
    expect(row.state).toBe('UNAVAILABLE');
  });

  it('prefers the panel item over the lookup item', () => {
    const [row] = buildRows(
      [link('a')],
      NONE,
      mapOf(item('a', 'panel')),
      lookup('READY', [], item('a', 'lookup')),
    );
    expect(row.item?.title).toBe('panel');
  });

  it('keeps a session item found after it leaves the panel', () => {
    const [row] = buildRows([link('a')], mapOf(item('a')), NONE, lookup('ERROR', ['ISSUE:a']));
    expect(row.state).toBe('FOUND');
  });
});

describe('mergeResolved', () => {
  it('adds items found in the panel or the lookup', () => {
    const merged = mergeResolved(NONE, [link('a'), link('b')], mapOf(item('a')), mapOf(item('b')));
    expect([...merged.keys()]).toEqual(['ISSUE:a', 'ISSUE:b']);
  });

  it('never replaces or removes an entry', () => {
    const previous = mapOf(item('a', 'first'));
    const merged = mergeResolved(previous, [], mapOf(item('a', 'second')), NONE);
    expect(merged).toBe(previous);
    expect(
      mergeResolved(previous, [link('a')], mapOf(item('a', 'second')), NONE).get('ISSUE:a')?.title,
    ).toBe('first');
  });

  it('returns the same map when nothing is added', () => {
    const previous = mapOf(item('a'));
    expect(mergeResolved(previous, [link('a'), link('z')], NONE, NONE)).toBe(previous);
  });
});
