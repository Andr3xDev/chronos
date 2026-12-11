import { Combobox as AriaCombobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { ChoiceOption } from '../choice-option';
import { FieldControl } from '../field/field-control';
import { FieldLabel, FieldMessage } from '../field/field-parts';
import { Icon } from '../icon/icon';
import { OVERLAYS_BY_Z_INDEX, injectPopoverConfig } from '../popover';

/** Lower case without accents, so "cafe" finds "Café". */
const normalize = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/**
 * A text field that chooses from a list narrowed by what is typed. The input and list are Angular
 * Aria's combobox and listbox (arrows, Enter, Escape); the list is a CDK overlay.
 *
 * For options that load as the person types, set `[filter]="false"`, answer `(queryChange)` with new
 * `options`, and the field keeps showing the label of what was chosen even when a later result no
 * longer contains it. A Signal Forms control (`[formField]`) or `[(value)]`.
 *
 * Open, the input is empty and the chosen label shows as its placeholder; closing without a choice
 * puts the label back and resets the query with `queryChange('')`.
 */
@Component({
  selector: 'app-combobox',
  imports: [
    AriaCombobox,
    CdkConnectedOverlay,
    CdkOverlayOrigin,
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
  styleUrl: './combobox.css',
  template: `
    <app-field-label
      [text]="label()"
      [required]="required()"
      [controlId]="controlId"
      [hidden]="hideLabel()"
    />
    <div class="nt-combo">
      <div
        class="nt-field__box"
        [class.nt-field__box--disabled]="disabled()"
        cdkOverlayOrigin
        #origin="cdkOverlayOrigin"
      >
        <input
          ngCombobox
          #combobox="ngCombobox"
          class="nt-field__bare"
          autocomplete="off"
          [id]="controlId"
          [softDisabled]="false"
          [disabled]="disabled()"
          [(value)]="text"
          [(expanded)]="expanded"
          [attr.name]="name() || null"
          [attr.placeholder]="shownPlaceholder() || null"
          [attr.aria-required]="required() || null"
          [attr.aria-invalid]="showsInvalid() ? 'true' : null"
          [attr.aria-describedby]="describedBy()"
          (input)="typed($event)"
          (keydown)="usingKeyboard.set(true)"
          (pointerdown)="usingKeyboard.set(false)"
          (click)="expanded.set(true)"
          (blur)="touch.emit()"
        />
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
            class="nt-pop nt-combo__list"
            (pointermove)="usingKeyboard.set(false)"
            (mousedown)="$event.preventDefault()"
          >
            <div
              ngComboboxWidget
              ngListbox
              #listbox="ngListbox"
              class="options"
              focusMode="activedescendant"
              selectionMode="explicit"
              [attr.aria-label]="label()"
              [activeDescendant]="listbox.activeDescendant()"
              [value]="selectedValues()"
              (valueChange)="choose($event)"
            >
              @for (option of shown(); track option.value) {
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
            @if (!shown().length) {
              <div class="nt-combo__none" role="status">{{ emptyText() }}</div>
            }
          </div>
        </ng-template>
      </ng-template>
    </div>
    <app-field-message [id]="messageId" [error]="errorMessage()" [hint]="hint()" />
  `,
})
export class Combobox<T = string> extends FieldControl implements FormValueControl<T | null> {
  readonly options = input.required<readonly ChoiceOption<T>[]>();
  /** What the list says when no option matches. */
  readonly emptyText = input.required<string>();
  readonly placeholder = input<string>();
  /** `false` when the options already arrive filtered, such as results of a request. */
  readonly filter = input(true, { transform: booleanAttribute });
  /** For a field whose purpose the layout already shows; the label stays its accessible name. */
  readonly hideLabel = input(false, { transform: booleanAttribute });
  readonly value = model<T | null>(null);
  /** What the person types, for options that load on demand. */
  readonly queryChange = output<string>();

  protected readonly text = signal('');
  protected readonly expanded = model(false);
  /** The active option only shows its focus ring while the keyboard drives the list. */
  protected readonly usingKeyboard = signal(false);
  protected readonly popover = injectPopoverConfig({ matchWidth: true });

  private readonly query = signal('');
  private readonly chosen = signal<ChoiceOption<T> | undefined>(undefined);

  protected readonly shown = computed(() => {
    const query = normalize(this.query());
    return this.filter() && query
      ? this.options().filter((option) => normalize(option.label).includes(query))
      : this.options();
  });
  protected readonly selectedValues = computed(() => {
    const value = this.value();
    return value === null ? [] : [value];
  });
  private readonly selectedLabel = computed(() => {
    const value = this.value();
    const chosen = this.chosen();
    return (
      this.options().find((option) => option.value === value)?.label ??
      (chosen?.value === value ? chosen?.label : undefined) ??
      ''
    );
  });

  /** Open, the input is empty so the whole list shows; the chosen label stays visible as the placeholder. */
  protected readonly shownPlaceholder = computed(
    () => (this.expanded() && this.selectedLabel()) || this.placeholder(),
  );

  constructor() {
    super('combobox');
    // Closed, the input always shows the chosen label, dropping any text typed and abandoned.
    effect(() => {
      if (this.expanded()) {
        // Typing opens the list too, and that text must stay.
        if (!untracked(this.query)) this.text.set('');
        return;
      }
      this.text.set(this.selectedLabel());
      this.resetQuery();
    });
  }

  private resetQuery(): void {
    if (!untracked(this.query)) return;
    this.query.set('');
    this.queryChange.emit('');
  }

  protected typed(event: Event): void {
    const query = (event.target as HTMLInputElement).value;
    this.query.set(query);
    this.queryChange.emit(query);
  }

  protected choose(values: T[]): void {
    const picked = this.options().find((option) => option.value === values[0]);
    if (!picked) return;
    this.chosen.set(picked);
    this.value.set(picked.value);
    this.expanded.set(false);
  }
}
