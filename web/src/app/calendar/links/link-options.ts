import { TranslationKey } from '../../i18n/en';
import { LinearItem } from '../../linear/linear-item.model';
import { ChoiceOption } from '../../ui/choice-option';
import { linkKey } from '../../linear/link-key';

/** Panel items not linked yet; projects and initiatives carry their kind so a name is not ambiguous. */
export function buildLinkOptions(
  items: readonly LinearItem[],
  linkedKeys: ReadonlySet<string>,
  t: (key: TranslationKey) => string,
): ChoiceOption[] {
  return items
    .filter((item) => !linkedKeys.has(linkKey(item.link)))
    .map((item) => ({
      value: linkKey(item.link),
      label:
        item.link.kind === 'ISSUE'
          ? item.title
          : `${item.title} (${t(`linear.kind.${item.link.kind}`).toLowerCase()})`,
    }));
}
