import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  viewChildren,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { ChoiceOption } from '../choice-option';
import { Tooltip } from '../tooltip/tooltip';

const ARROW_STEP: Record<string, number> = {
  ArrowLeft: -1,
  ArrowUp: -1,
  ArrowRight: 1,
  ArrowDown: 1,
};

/**
 * One choice among two to four short options. A radio group: only the chosen option is in the Tab
 * order and the arrows move the choice. Neither Angular Aria nor the CDK has a radio group, so the
 * roving focus is written here.
 */
@Component({
  selector: 'app-segmented',
  imports: [Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nt-seg',
    role: 'radiogroup',
    '[attr.aria-label]': 'label()',
    '[attr.aria-disabled]': 'disabled() || null',
    '(keydown)': 'moveChoice($event)',
    '(focusout)': 'touchWhenLeft($event)',
  },
  template: `
    @for (option of options(); track option.value) {
      <button
        #optionButton
        type="button"
        role="radio"
        class="nt-seg__opt"
        [attr.aria-checked]="option.value === value()"
        [tabindex]="option.value === tabStop() ? 0 : -1"
        [disabled]="disabled() || option.disabled"
        [appTooltip]="option.label"
        [appTooltipShortcut]="option.shortcut"
        [appTooltipKeyShortcuts]="option.keyShortcuts"
        [appTooltipEnabled]="!!option.shortcut"
        (click)="value.set(option.value)"
      >
        <span class="nt-seg__label">{{ option.label }}</span>
      </button>
    }
  `,
})
export class Segmented<T extends string = string> implements FormValueControl<T | null> {
  /** The accessible name of the group. */
  readonly label = input.required<string>();
  readonly options = input.required<readonly ChoiceOption<T>[]>();
  readonly value = model<T | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touch = output<void>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('optionButton');

  /** The chosen option, or the first enabled one while nothing is chosen. */
  protected readonly tabStop = computed(() => {
    const options = this.options();
    return (
      options.find((option) => option.value === this.value() && !option.disabled) ??
      options.find((option) => !option.disabled)
    )?.value;
  });

  /** Moves focus to the option that holds the Tab stop. */
  focus(): void {
    const index = this.options().findIndex((option) => option.value === this.tabStop());
    this.buttons()[index]?.nativeElement.focus();
  }

  /** Arrows move focus between the options, which is not leaving the group. */
  protected touchWhenLeft(event: FocusEvent): void {
    if (!this.element.contains(event.relatedTarget as Node | null)) this.touch.emit();
  }

  protected moveChoice(event: KeyboardEvent): void {
    const step = ARROW_STEP[event.key];
    const options = this.options();
    const from = this.buttons().findIndex((button) => button.nativeElement === event.target);
    if (!step || from < 0) return;

    event.preventDefault();
    for (let distance = 1; distance < options.length; distance++) {
      const index = (from + step * distance + options.length * distance) % options.length;
      if (options[index].disabled) continue;
      this.value.set(options[index].value);
      this.buttons()[index].nativeElement.focus();
      return;
    }
  }
}
