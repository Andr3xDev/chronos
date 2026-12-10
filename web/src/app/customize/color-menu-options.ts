import { TranslationKey } from '../i18n/en';
import { BlockColor } from '../block-style/block-style.model';
import { MenuOption } from '../ui/menu-button/menu-button';

/** The menu entries of a color list, named by the dictionary rather than the token. */
export const colorMenuOptions = <T extends BlockColor>(
  colors: readonly T[],
  translate: (key: TranslationKey) => string,
): MenuOption<T>[] =>
  colors.map((color) => ({
    value: color,
    label: translate(`customize.color.${color}` as TranslationKey),
  }));
