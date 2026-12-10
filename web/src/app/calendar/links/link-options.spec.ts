import { describe, expect, it } from 'vitest';
import { resolveText } from '../../i18n/language';
import { LinearItem, LinkKind } from '../../linear/linear-item.model';
import { buildLinkOptions } from './link-options';

const item = (kind: LinkKind, externalId: string, title: string): LinearItem => ({
  link: { provider: 'LINEAR', kind, externalId },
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

const t = (key: Parameters<typeof resolveText>[1]): string => resolveText('EN', key);

describe('buildLinkOptions', () => {
  const items = [item('ISSUE', 'x', 'Fix login'), item('PROJECT', 'x', 'Auth')];

  it('leaves out a linked kind and id but offers the same id under another kind', () => {
    const options = buildLinkOptions(items, new Set(['ISSUE:x']), t);
    expect(options.map((option) => option.value)).toEqual(['PROJECT:x']);
  });

  it('labels projects and initiatives with their kind', () => {
    const options = buildLinkOptions([...items, item('INITIATIVE', 'i', 'Growth')], new Set(), t);
    expect(options.map((option) => option.label)).toEqual([
      'Fix login',
      'Auth (project)',
      'Growth (initiative)',
    ]);
  });
});
