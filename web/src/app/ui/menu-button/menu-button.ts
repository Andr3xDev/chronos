import { Menu, MenuItem, MenuTrigger } from '@angular/aria/menu';
import { CdkConnectedOverlay } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { Button } from '../button/button';
import { ChoiceOption } from '../choice-option';
import { Icon, IconName } from '../icon/icon';
import { IconButton } from '../icon-button/icon-button';
import { OVERLAYS_BY_Z_INDEX, injectPopoverConfig, injectTriggerFocus } from '../popover';

export interface MenuOption<T = string> extends ChoiceOption<T> {
  readonly icon?: IconName;
  /** A destructive action reads in danger. */
  readonly tone?: 'danger';
}

/**
 * A button that opens its own menu. Opening, closing, arrows, Home/End, typeahead and the
 * trigger's ARIA come from Angular Aria; the placement from the CDK overlay.
 *
 * - `mode="actions"` (default): every item runs something and the menu closes.
 * - `mode="choice"`: one value is chosen and checked; `value` is two-way bindable.
 *
 * Variants: `icon` (a "···" or `icon`, named by `label`), `button` (secondary, text `label`) and
 * `value` (the quiet current-value button of a SettingRow).
 */
@Component({
  selector: 'app-menu-button',
  imports: [Button, CdkConnectedOverlay, Icon, IconButton, Menu, MenuItem, MenuTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [OVERLAYS_BY_Z_INDEX],
  host: { class: 'nt-menubutton' },
  template: `
    @switch (variant()) {
      @case ('icon') {
        <button
          app-icon-button
          ngMenuTrigger
          [menu]="menu()"
          [label]="label()"
          [icon]="icon() ?? 'more'"
          [size]="size()"
          [disabled]="disabled()"
        ></button>
      }
      @case ('button') {
        <button
          app-button
          ngMenuTrigger
          [menu]="menu()"
          [icon]="icon()"
          [size]="size()"
          [disabled]="disabled()"
        >
          {{ label() }}
        </button>
      }
      @default {
        <button
          ngMenuTrigger
          type="button"
          class="nt-setting__value"
          [menu]="menu()"
          [disabled]="disabled()"
          [attr.aria-describedby]="describedBy()"
        >
          <span class="nt-setting__current">{{ currentLabel() }}</span>
          <app-icon name="chevron-down" />
        </button>
      }
    }
    <ng-template
      [cdkConnectedOverlay]="popover"
      [cdkConnectedOverlayOrigin]="origin()!"
      [cdkConnectedOverlayOpen]="expanded()"
      (detach)="onDetach()"
    >
      <div
        ngMenu
        class="nt-menu"
        [attr.aria-label]="heading() || null"
        (itemSelected)="choose($event)"
      >
        @if (heading()) {
          <span class="nt-menu__title" aria-hidden="true">{{ heading() }}</span>
        }
        @for (option of options(); track option.value) {
          <div
            ngMenuItem
            class="nt-menu__item"
            [class.nt-menu__item--danger]="option.tone === 'danger'"
            [value]="option.value"
            [searchTerm]="option.label"
            [disabled]="!!option.disabled"
            [role]="mode() === 'choice' ? 'menuitemradio' : 'menuitem'"
            [attr.aria-checked]="mode() === 'choice' ? option.value === value() : null"
          >
            <span class="nt-inline nt-menu__text">
              @if (option.icon) {
                <app-icon [name]="option.icon" />
              }
              {{ option.label }}
            </span>
            @if (mode() === 'choice' && option.value === value()) {
              <app-icon name="check" />
            }
          </div>
        }
      </div>
    </ng-template>
  `,
})
export class MenuButton<T = string> {
  readonly options = input.required<readonly MenuOption<T>[]>();
  /** The accessible name of the `icon` variant and the text of the `button` variant. */
  readonly label = input.required<string>();
  readonly variant = input<'icon' | 'button' | 'value'>('icon');
  readonly mode = input<'actions' | 'choice'>('actions');
  /** The icon of the `icon` variant (a "···" by default) and an optional one on the `button` variant. */
  readonly icon = input<IconName>();
  readonly size = input<'md' | 'sm'>('md');
  /** A short heading inside the menu; it also names the menu for screen readers. */
  readonly heading = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The `value` variant is named by its current value and described by this element, such as a setting's label. */
  readonly describedBy = input<string>();
  readonly value = model<T | null>(null);
  /** The value of the item that was picked, in both modes. */
  readonly picked = output<T>();

  protected readonly popover = injectPopoverConfig({ align: 'end' });
  private readonly document = inject(DOCUMENT);
  private readonly focusTrigger = injectTriggerFocus();

  private readonly trigger = viewChild(MenuTrigger);
  protected readonly menu = viewChild(Menu);
  /** The button, not the host: a parent that stretches the host would put the menu away from the button. */
  protected readonly origin = computed(() => this.trigger()?.element);
  protected readonly expanded = computed(() => this.trigger()?.expanded() ?? false);
  protected readonly currentLabel = computed(
    () => this.options().find((option) => option.value === this.value())?.label ?? '',
  );

  protected choose(value: T | undefined): void {
    if (value === undefined) return;
    if (this.mode() === 'choice') this.value.set(value);
    this.picked.emit(value);
    this.trigger()?.close();
  }

  /** Any way the menu goes away (item, Escape, Tab, scroll) ends here, with focus back on the trigger if it was lost. */
  protected onDetach(): void {
    const trigger = this.trigger();
    trigger?.close();
    const active = this.document.activeElement;
    if (trigger && (!active || active === this.document.body)) this.focusTrigger(trigger.element);
  }
}
