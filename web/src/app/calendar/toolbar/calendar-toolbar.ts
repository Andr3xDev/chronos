import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { TranslationKey } from '../../i18n/en';
import { LanguageService } from '../../i18n/language.service';
import { Button } from '../../ui/button/button';
import { ChoiceOption } from '../../ui/choice-option';
import { IconButton } from '../../ui/icon-button/icon-button';
import { shortcutHint, shortcutKeyName } from '../../shortcuts/help-rows';
import { Segmented } from '../../ui/segmented/segmented';
import { Tooltip } from '../../ui/tooltip/tooltip';
import { CalendarState } from '../calendar-state';
import { CalendarView } from '../calendar-view';
import { EventEditor } from '../editing/event-editor';
import { formatRangeLabel } from '../time/format-time';

const PERCENT = 100;

@Component({
  selector: 'app-calendar-toolbar',
  imports: [Button, IconButton, Segmented, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './calendar-toolbar.css',
  templateUrl: './calendar-toolbar.html',
})
export class CalendarToolbar {
  protected readonly state = inject(CalendarState);
  protected readonly language = inject(LanguageService);
  protected readonly editor = inject(EventEditor);
  private readonly newEventButton = viewChild.required('newEvent', {
    read: ElementRef<HTMLElement>,
  });

  protected readonly rangeLabel = computed(() =>
    formatRangeLabel(this.state.days(), {
      monthName: (month) => this.language.t(`calendar.month.${month}` as TranslationKey),
      sameMonth: this.language.t('calendar.range.sameMonth'),
      crossMonth: this.language.t('calendar.range.crossMonth'),
      crossYear: this.language.t('calendar.range.crossYear'),
    }),
  );
  protected readonly zoomPercent = computed(() => Math.round(this.state.zoom() * PERCENT));
  protected readonly viewOptions = computed<ChoiceOption<CalendarView>[]>(() => [
    {
      value: 'THREE_DAYS',
      label: this.language.t('calendar.view.threeDays'),
      shortcut: shortcutHint('THREE_DAYS'),
      keyShortcuts: shortcutKeyName('THREE_DAYS'),
    },
    {
      value: 'WEEK',
      label: this.language.t('calendar.view.week'),
      shortcut: shortcutHint('WEEK'),
      keyShortcuts: shortcutKeyName('WEEK'),
    },
  ]);
  protected readonly hint = shortcutHint;
  protected readonly keyName = shortcutKeyName;

  constructor() {
    afterRenderEffect({
      write: () => {
        if (this.editor.focusRequest()?.target !== 'NEW_EVENT') return;
        this.newEventButton().nativeElement.focus({ preventScroll: true });
        this.editor.focusRequest.set(null);
      },
    });
  }

  protected chooseView(view: CalendarView | null): void {
    if (view) this.state.setView(view);
  }
}
