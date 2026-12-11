import { TranslationKey } from '../i18n/en';
import { BlockColor } from '../block-style/block-style.model';
import { PALETTE } from '../block-style/block-style-defaults';
import { EventType } from '../calendar/events/event.model';
import { ColorBlockerOf } from '../block-style/color-rules';
import { interpolate } from '../i18n/interpolate';
import { ChoiceOption } from '../ui/choice-option';

/** A swatch: the color named by the dictionary, and its screen reader name; the tooltip shows it only when blocked. */
export interface ColorChoice extends ChoiceOption<BlockColor> {
  readonly description: string;
}

/** The whole palette in its fixed order; a blocked color is disabled and its description says why. */
export const colorChoices = (
  blocker: ColorBlockerOf,
  translate: (key: TranslationKey) => string,
  typeName?: (type: EventType) => string,
): ColorChoice[] =>
  PALETTE.map((color) => {
    const label = translate(`customize.color.${color}` as TranslationKey);
    const blocked = blocker(color);
    if (!blocked) return { value: color, label, description: label };
    const reason =
      blocked.kind === 'STATUS'
        ? translate('customize.color.reservedForStatus')
        : interpolate(translate('customize.color.taken'), {
            name:
              blocked.owner === 'LINKED'
                ? translate('customize.linkedBlocks')
                : (typeName?.(blocked.owner) ?? blocked.owner),
          });
    return { value: color, label, disabled: true, description: `${label}. ${reason}` };
  });
