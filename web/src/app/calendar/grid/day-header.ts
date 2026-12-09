import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TranslationKey } from '../../i18n/en';
import { interpolate } from '../../i18n/interpolate';
import { LanguageService } from '../../i18n/language.service';
import { Icon } from '../../ui/icon/icon';
import { IsoDate, parseIsoDate, weekdayOf } from '../../ui/date-picker/plain-date';

/** The header of one day column: a button that widens the day or restores its width. */
@Component({
  selector: 'app-day-header',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './day-header.css',
  templateUrl: './day-header.html',
})
export class DayHeader {
  private readonly language = inject(LanguageService);

  readonly day = input.required<IsoDate>();
  readonly isToday = input(false);
  readonly widened = input(false);
  readonly widenToggled = output<void>();

  private readonly date = computed(() => parseIsoDate(this.day())!);
  protected readonly dayNumber = computed(() => this.date().day);
  protected readonly weekday = computed(() =>
    this.language.t(`calendar.weekday.${weekdayOf(this.date())}` as TranslationKey),
  );
  protected readonly label = computed(() =>
    interpolate(this.language.t(this.widened() ? 'calendar.restoreDay' : 'calendar.widenDay'), {
      day: `${this.weekday()} ${this.dayNumber()}`,
    }),
  );
}
