/** An option of Segmented, Select, Combobox and the choice mode of MenuButton. */
export interface ChoiceOption<T = string> {
  readonly value: T;
  readonly label: string;
  readonly disabled?: boolean;
  /** The key that picks this option, shown in a tooltip (Segmented only). */
  readonly shortcut?: string;
  /** That key as an `aria-keyshortcuts` key name. */
  readonly keyShortcuts?: string;
}
