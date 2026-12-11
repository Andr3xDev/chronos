import { ColorBlockerOf } from '../block-style/color-rules';
import { colorChoices } from './color-menu-options';

const translate = (key: string) => (key === 'customize.color.taken' ? 'Taken by {name}' : key);

describe('colorChoices', () => {
  const reasonOf = (blocker: ColorBlockerOf) =>
    colorChoices(blocker, translate, (type) => `type ${type}`).find((choice) => choice.disabled)
      ?.description;

  it.each<[string, ReturnType<ColorBlockerOf>, string]>([
    ['the event type that took the color', { kind: 'TAKEN', owner: 'MEETING' }, 'type MEETING'],
    [
      'the linked blocks that took the color',
      { kind: 'TAKEN', owner: 'LINKED' },
      'customize.color.takenByLinked',
    ],
    ['the status reservation', { kind: 'STATUS' }, 'customize.color.reservedForStatus'],
  ])('names %s', (_name, blocker, expected) => {
    expect(reasonOf(() => blocker)).toContain(expected);
  });
});
