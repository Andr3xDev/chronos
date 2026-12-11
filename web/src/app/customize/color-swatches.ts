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
import { Tooltip } from '../ui/tooltip/tooltip';
import { uniqueId } from '../ui/unique-id';
import { ColorChoice } from './color-menu-options';

/** The colors a control may take, as native radios: the browser gives the grouping and the arrow keys. */
@Component({
  selector: 'app-color-swatches',
  imports: [Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './color-swatches.css',
  host: { role: 'radiogroup', '[attr.aria-label]': 'label()' },
  template: `
    @for (option of options(); track option.value) {
      <label
        class="swatch"
        [style.--swatch-surface]="surface(option.value)"
        [style.--swatch-mark]="mark(option.value)"
        [appTooltip]="option.description"
        [appTooltipEnabled]="option.disabled"
      >
        <input
          #radio
          type="radio"
          class="nt-sr"
          [name]="group"
          [attr.aria-label]="option.description"
          [checked]="option.value === value()"
          [disabled]="disabled() || option.disabled"
          (change)="pick(option.value)"
        />
      </label>
    }
  `,
})
export class ColorSwatches {
  /** What the group sets, for screen readers. */
  readonly label = input.required<string>();
  readonly options = input.required<readonly ColorChoice[]>();
  readonly value = input.required<BlockColor>();
  readonly disabled = input(false);
  readonly picked = output<BlockColor>();

  protected readonly group = uniqueId('color-swatches');
  protected readonly surface = colorSurface;
  protected readonly mark = colorMark;

  private readonly radios = viewChildren<ElementRef<HTMLInputElement>>('radio');

  /** `[checked]` is one-way: a pick that leaves `value` unchanged would otherwise stay checked. */
  protected pick(color: BlockColor): void {
    this.picked.emit(color);
    const options = this.options();
    this.radios().forEach((radio, index) => {
      radio.nativeElement.checked = options[index].value === this.value();
    });
  }
}
