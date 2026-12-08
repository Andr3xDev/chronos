/** An option of Segmented, Select, Combobox and the choice mode of MenuButton. */
export interface ChoiceOption<T = string> {
  readonly value: T;
  readonly label: string;
  readonly disabled?: boolean;
}
