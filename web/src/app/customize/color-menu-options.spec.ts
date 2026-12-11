import { ColorBlockerOf } from '../block-style/color-rules';
import { colorChoices } from './color-menu-options';

const translate = (key: string) => (key === 'customize.color.taken' ? 'Taken by {name}' : key);

describe('colorChoices', () => {
  const reasonOf = (blocker: ColorBlockerOf) =>
    colorChoices(blocker, translate, (type) => `type ${type}`).find((choice) => choice.disabled)
      ?.description;

  it('names the event type that took the color', () => {
    expect(reasonOf(() => ({ kind: 'TAKEN', owner: 'MEETING' }))).toContain('type MEETING');
  });

  it('names the linked blocks that took the color', () => {
    expect(reasonOf(() => ({ kind: 'TAKEN', owner: 'LINKED' }))).toContain(
      'customize.linkedBlocks',
    );
  });

  it('says the color is reserved for status', () => {
    expect(reasonOf(() => ({ kind: 'STATUS' }))).toContain('customize.color.reservedForStatus');
  });
});
