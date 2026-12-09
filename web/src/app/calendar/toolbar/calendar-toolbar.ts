import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslationKey } from '../../i18n/en';
import { LanguageService } from '../../i18n/language.service';
import { Button } from '../../ui/button/button';
import { ChoiceOption } from '../../ui/choice-option';
import { IconButton } from '../../ui/icon-button/icon-button';
import { Segmented } from '../../ui/segmented/segmented';
import { CalendarState } from '../calendar-state';
import { CalendarView } from '../calendar-view';
import { formatRangeLabel } from '../time/format-time';

const PERCENT = 100;

@Component({
  selector: 'app-calendar-toolbar',
  imports: [Button, IconButton, Segmented],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './calendar-toolbar.css',
  templateUrl: './calendar-toolbar.html',
})
export class CalendarToolbar {
  protected readonly state = inject(CalendarState);
  protected readonly language = inject(LanguageService);

  protected readonly rangeLabel = computed(() =>
    formatRangeLabel(this.state.days(), {
      monthName: (month) => this.language.t(`calendar.month.${month}` as TranslationKey),
      sameMonth: this.language.t('calendar.range.sameMonth'),
      crossMonth: this.language.t('calendar.range.crossMonth'),
    }),
  );
  protected readonly zoomPercent = computed(() => Math.round(this.state.zoom() * PERCENT));
  protected readonly viewOptions = computed<ChoiceOption<CalendarView>[]>(() => [
    { value: 'THREE_DAYS', label: this.language.t('calendar.view.threeDays') },
    { value: 'WEEK', label: this.language.t('calendar.view.week') },
  ]);

  protected chooseView(view: CalendarView | null): void {
    if (view) this.state.setView(view);
  }
}
