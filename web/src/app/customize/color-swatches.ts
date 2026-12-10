import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChildren,
} from '@angular/core';
import { colorMark, colorSurface } from '../block-style/block-style-defaults';
import { BlockColor } from '../block-style/block-style.model';
import { ChoiceOption } from '../ui/choice-option';
import { uniqueId } from '../ui/unique-id';

/** The colors a control may take, as native radios: the browser gives the grouping and the arrow keys. */
@Component({
  selector: 'app-color-swatches',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './color-swatches.css',
  host: { role: 'radiogroup', '[attr.aria-label]': 'label()' },
  template: `
    @for (option of options(); track option.value) {
      <label
        class="swatch"
        [style.--swatch-surface]="surface(option.value)"
        [style.--swatch-mark]="mark(option.value)"
      >
        <input
          #radio
          type="radio"
          class="nt-sr"
          [name]="group"
          [attr.aria-label]="option.label"
          [checked]="option.value === value()"
          [disabled]="disabled()"
          (change)="pick(option.value)"
        />
      </label>
    }
  `,
})
export class ColorSwatches<T extends BlockColor = BlockColor> {
  /** What the group sets, for screen readers. */
  readonly label = input.required<string>();
  readonly options = input.required<readonly ChoiceOption<T>[]>();
  readonly value = input.required<T>();
  readonly disabled = input(false);
  readonly picked = output<T>();

  protected readonly group = uniqueId('color-swatches');
  protected readonly surface = colorSurface;
  protected readonly mark = colorMark;

  private readonly radios = viewChildren<ElementRef<HTMLInputElement>>('radio');

  /** `[checked]` is one-way: a pick that leaves `value` unchanged would otherwise stay checked. */
  protected pick(color: T): void {
    this.picked.emit(color);
    const options = this.options();
    this.radios().forEach((radio, index) => {
      radio.nativeElement.checked = options[index].value === this.value();
    });
  }
}
