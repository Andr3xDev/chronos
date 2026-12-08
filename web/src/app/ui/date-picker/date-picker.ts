import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  LOCALE_ID,
  computed,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { FieldControl } from '../field/field-control';
import { FieldLabel, FieldMessage } from '../field/field-parts';
import { Icon } from '../icon/icon';
import { OVERLAYS_BY_Z_INDEX, injectPopoverConfig, injectTriggerFocus } from '../popover';
import { uniqueId } from '../unique-id';
import { Calendar, CalendarLabels } from './calendar';
import { IsoDate, Weekday, parseIsoDate, toUtcDate, todayIso } from './plain-date';

export interface DatePickerLabels extends CalendarLabels {
  /** The accessible name of the calendar popover. */
  readonly calendar: string;
}

/**
 * A field that chooses a calendar day. Its value is a plain date, `YYYY-MM-DD` (see `plain-date.ts`
 * for why not a `Date`), or `null`. The calendar opens in a CDK overlay. A Signal Forms control
 * (`[formField]`) or `[(value)]`.
 */
@Component({
  selector: 'app-date-picker',
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, Calendar, FieldLabel, FieldMessage, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [OVERLAYS_BY_Z_INDEX],
  template: `
    <app-field-label
      [text]="label()"
      [required]="required()"
      [controlId]="controlId"
      [id]="labelId"
    />
    <div class="nt-date">
      <button
        #trigger
        type="button"
        cdkOverlayOrigin
        #origin="cdkOverlayOrigin"
        class="nt-field__box nt-date__trigger"
        aria-haspopup="dialog"
        [class.nt-date__trigger--empty]="!value()"
        [class.nt-field__box--disabled]="disabled()"
        [id]="controlId"
        [disabled]="disabled()"
        [attr.aria-expanded]="open()"
        [attr.aria-labelledby]="labelId + ' ' + valueId"
        [attr.aria-required]="required() || null"
        [attr.aria-invalid]="showsInvalid() ? 'true' : null"
        [attr.aria-describedby]="describedBy()"
        (click)="open.set(!open())"
        (blur)="touchWhenClosed()"
      >
        <span class="nt-field__affix"><app-icon name="calendar" /></span>
        <span class="nt-date__value" [id]="valueId">{{ display() }}</span>
      </button>
      <ng-template
        [cdkConnectedOverlay]="popover"
        [cdkConnectedOverlayOrigin]="origin"
        [cdkConnectedOverlayOpen]="open()"
        (detach)="onDetach()"
        (overlayOutsideClick)="closeOnOutsideClick($event)"
      >
        <div
          class="nt-pop nt-date__pop"
          role="dialog"
          [attr.aria-label]="labels().calendar"
          (keydown)="leaveOnTab($event)"
        >
          <app-calendar
            autoFocus
            [value]="value()"
            [min]="min()"
            [max]="max()"
            [locale]="locale()"
            [firstDayOfWeek]="firstDayOfWeek()"
            [labels]="labels()"
            [today]="today()"
            (valueChange)="choose($event)"
          />
        </div>
      </ng-template>
    </div>
    <app-field-message [id]="messageId" [error]="errorMessage()" [hint]="hint()" />
  `,
})
export class DatePicker extends FieldControl implements FormValueControl<IsoDate | null> {
  readonly value = model<IsoDate | null>(null);
  /** The earliest and latest day that can be chosen. Set them on the element: Signal Forms' `min` and `max` rules are numeric, so they do not feed a string date. */
  readonly min = input<IsoDate>();
  readonly max = input<IsoDate>();
  readonly locale = input(inject(LOCALE_ID));
  /** 0 is Sunday, 1 Monday. Defaults to the first day of the week in `locale`. */
  readonly firstDayOfWeek = input<Weekday>();
  readonly labels = input.required<DatePickerLabels>();
  /** Shown while no day is chosen. */
  readonly placeholder = input<string>();
  /** The day marked as today; defaults to the person's current date. */
  readonly today = input<IsoDate>(todayIso());

  protected readonly open = model(false);
  protected readonly popover = injectPopoverConfig();
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly document = inject(DOCUMENT);
  private readonly focusTrigger = injectTriggerFocus();
  /** The trigger is a button, so `<label for>` would name it by the label alone and drop the chosen day. */
  protected readonly labelId = uniqueId('date-picker-label');
  protected readonly valueId = uniqueId('date-picker-value');

  protected readonly display = computed(() => {
    const date = parseIsoDate(this.value());
    if (!date) return this.placeholder() ?? '';
    return new Intl.DateTimeFormat(this.locale(), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(toUtcDate(date));
  });

  constructor() {
    super('date-picker');
  }

  protected choose(value: IsoDate | null): void {
    this.value.set(value);
    this.open.set(false);
  }

  /**
   * The popover sits at the end of the page, so Tab out of its last control or Shift+Tab out of its
   * first would leave the page's order. It closes and focus goes where an inline popover would have
   * sent it: Tab on past the field, Shift+Tab onto the field.
   */
  protected leaveOnTab(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const tabbable = (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
      'button:not(:disabled):not([tabindex="-1"])',
    );
    const edge = tabbable[event.shiftKey ? 0 : tabbable.length - 1];
    if (event.target !== edge) return;
    this.trigger().nativeElement.focus();
    this.open.set(false);
    if (event.shiftKey) event.preventDefault();
  }

  /** A click on the field itself is its own toggle. */
  protected closeOnOutsideClick(event: MouseEvent): void {
    if (!this.trigger().nativeElement.contains(event.target as Node)) this.open.set(false);
  }

  /** Opening the calendar moves focus off the field, which is not leaving it: only a closed field is touched on blur. */
  protected touchWhenClosed(): void {
    if (!this.open()) this.touch.emit();
  }

  /** The popover is gone by pick, Escape, scroll or a click outside; focus returns to the field unless the person moved it elsewhere. */
  protected onDetach(): void {
    this.open.set(false);
    this.touch.emit();
    const active = this.document.activeElement;
    if (!active || active === this.document.body) this.focusTrigger(this.trigger().nativeElement);
  }
}
