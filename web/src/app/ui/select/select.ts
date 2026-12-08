import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { ChoiceOption } from '../choice-option';
import { FieldControl } from '../field/field-control';
import { FieldLabel, FieldMessage } from '../field/field-parts';
import { Icon } from '../icon/icon';
import { OVERLAYS_BY_Z_INDEX, injectPopoverConfig } from '../popover';
import { uniqueId } from '../unique-id';

/**
 * A dropdown to choose one option, with the field's label, hint and error. The trigger and list
 * are Angular Aria's readonly combobox and listbox (arrows, Home/End, Enter and Space, Escape,
 * typeahead); the list is a CDK overlay. A Signal Forms control (`[formField]`) or `[(value)]`.
 */
@Component({
  selector: 'app-select',
  imports: [
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    Combobox,
    ComboboxPopup,
    ComboboxWidget,
    FieldLabel,
    FieldMessage,
    Icon,
    Listbox,
    Option,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [OVERLAYS_BY_Z_INDEX],
  styleUrl: './select.css',
  template: `
    <app-field-label
      [text]="label()"
      [required]="required()"
      [id]="labelId"
      (click)="trigger.focus()"
    />
    <div class="nt-select">
      <div
        #trigger
        ngCombobox
        #combobox="ngCombobox"
        cdkOverlayOrigin
        #origin="cdkOverlayOrigin"
        class="nt-field__box nt-select__trigger"
        [class.nt-field__box--disabled]="disabled()"
        [class.nt-select__trigger--empty]="!selected()"
        [id]="controlId"
        [disabled]="disabled()"
        [(expanded)]="expanded"
        [attr.aria-labelledby]="labelId"
        [attr.aria-required]="required() || null"
        [attr.aria-invalid]="showsInvalid() ? 'true' : null"
        [attr.aria-describedby]="describedBy()"
        (keydown)="usingKeyboard.set(true)"
        (pointerdown)="usingKeyboard.set(false)"
        (blur)="touch.emit()"
      >
        <span class="nt-select__value">{{ selected()?.label ?? placeholder() }}</span>
        <span class="nt-field__affix nt-field__affix--end"><app-icon name="chevron-down" /></span>
      </div>
      <ng-template ngComboboxPopup [combobox]="combobox">
        <ng-template
          [cdkConnectedOverlay]="popover"
          [cdkConnectedOverlayOrigin]="origin"
          [cdkConnectedOverlayOpen]="true"
          (detach)="expanded.set(false)"
        >
          <div
            ngComboboxWidget
            ngListbox
            #listbox="ngListbox"
            class="nt-pop nt-select__list"
            focusMode="activedescendant"
            selectionMode="explicit"
            [attr.aria-labelledby]="labelId"
            [activeDescendant]="listbox.activeDescendant()"
            [value]="selectedValues()"
            (valueChange)="choose($event)"
            (pointermove)="usingKeyboard.set(false)"
            (mousedown)="$event.preventDefault()"
          >
            @for (option of options(); track option.value) {
              <div
                ngOption
                #item="ngOption"
                class="nt-menu__item"
                [class.nt-menu__item--active]="item.active()"
                [class.nt-menu__item--kbd]="item.active() && usingKeyboard()"
                [value]="option.value"
                [label]="option.label"
                [disabled]="!!option.disabled"
              >
                <span class="nt-menu__text">{{ option.label }}</span>
                @if (option.value === value()) {
                  <app-icon name="check" />
                }
              </div>
            }
          </div>
        </ng-template>
      </ng-template>
    </div>
    <app-field-message [id]="messageId" [error]="errorMessage()" [hint]="hint()" />
  `,
})
export class Select<T = string> extends FieldControl implements FormValueControl<T | null> {
  readonly options = input.required<readonly ChoiceOption<T>[]>();
  /** Shown while nothing is chosen. */
  readonly placeholder = input<string>();
  readonly value = model<T | null>(null);

  protected readonly expanded = model(false);
  /** The active option only shows its focus ring while the keyboard drives the list. */
  protected readonly usingKeyboard = signal(false);
  protected readonly labelId = uniqueId('select-label');
  protected readonly popover = injectPopoverConfig({ matchWidth: true });
  protected readonly selected = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );
  protected readonly selectedValues = computed(() => {
    const selected = this.selected();
    return selected ? [selected.value] : [];
  });

  constructor() {
    super('select');
  }

  protected choose(values: T[]): void {
    if (!values.length) return;
    this.value.set(values[0]);
    this.expanded.set(false);
  }
}
