import { TranslationKey } from '../i18n/en';
import { BlockColor } from '../block-style/block-style.model';
import { ChoiceOption } from '../ui/choice-option';

/** The choices of a color list, named by the dictionary rather than the token. */
export const colorChoiceOptions = <T extends BlockColor>(
  colors: readonly T[],
  translate: (key: TranslationKey) => string,
): ChoiceOption<T>[] =>
  colors.map((color) => ({
    value: color,
    label: translate(`customize.color.${color}` as TranslationKey),
  }));
