import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatClock } from '../calendar/time/format-time';
import { HOURS_PER_DAY } from '../calendar/grid/grid-geometry';
import { Language } from '../i18n/language';
import { LanguageService } from '../i18n/language.service';
import { ThemePreference, ThemeService } from '../theme/theme.service';
import { Button } from '../ui/button/button';
import { Card } from '../ui/card/card';
import { ChoiceOption } from '../ui/choice-option';
import { MenuButton } from '../ui/menu-button/menu-button';
import { PageHeader } from '../ui/page-header/page-header';
import { SettingRow } from '../ui/setting-row/setting-row';
import { ToastService } from '../ui/toast/toast.service';
import { WorkingHoursService } from '../working-hours/working-hours.service';
import { LinearCard } from './linear-card';

const MINUTES_PER_HOUR = 60;

/** Language names are never translated: each one is written in its own language. */
const LANGUAGE_OPTIONS: readonly ChoiceOption<Language>[] = [
  { value: 'EN', label: 'English' },
  { value: 'ES', label: 'Español' },
];

@Component({
  selector: 'app-settings-page',
  imports: [Button, Card, LinearCard, MenuButton, PageHeader, RouterLink, SettingRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../shell/page-shell.css', './settings-page.css'],
  template: `
    <app-page-header [heading]="language.t('nav.settings')" />
    <app-card [heading]="language.t('settings.general')">
      <div>
        <app-setting-row
          [label]="language.t('settings.language')"
          [options]="languageOptions"
          [value]="language.language()"
          (valueChange)="changeLanguage($event)"
        />
        <app-setting-row
          [label]="language.t('settings.theme')"
          [options]="themeOptions()"
          [value]="theme.preference()"
          (valueChange)="changeTheme($event)"
        />
        <app-setting-row #workingHoursRow [label]="language.t('settings.workingHours')">
          <span class="hours">
            <button
              type="button"
              role="switch"
              class="nt-switch"
              [attr.aria-checked]="workingHours.enabled()"
              [attr.aria-labelledby]="workingHoursRow.labelId"
              (click)="workingHours.setEnabled(!workingHours.enabled())"
            >
              <span class="nt-switch__track"><span class="nt-switch__knob"></span></span>
            </button>
            <app-menu-button
              variant="value"
              mode="choice"
              [options]="startHourOptions()"
              [label]="language.t('settings.workingHours.start')"
              [heading]="language.t('settings.workingHours.start')"
              [describedBy]="workingHoursRow.labelId"
              [disabled]="!workingHours.enabled()"
              [value]="workingHours.startHour()"
              (picked)="workingHours.setStartHour($event)"
            />
            <span class="to">{{ language.t('settings.workingHours.to') }}</span>
            <app-menu-button
              variant="value"
              mode="choice"
              [options]="endHourOptions()"
              [label]="language.t('settings.workingHours.end')"
              [heading]="language.t('settings.workingHours.end')"
              [describedBy]="workingHoursRow.labelId"
              [disabled]="!workingHours.enabled()"
              [value]="workingHours.endHour()"
              (picked)="workingHours.setEndHour($event)"
            />
          </span>
        </app-setting-row>
        <app-setting-row [label]="language.t('settings.eventTypes')">
          <a app-button size="sm" routerLink="/customize">{{ language.t('common.customize') }}</a>
        </app-setting-row>
      </div>
    </app-card>
    <app-linear-card />
  `,
})
export class SettingsPage {
  protected readonly language = inject(LanguageService);
  protected readonly theme = inject(ThemeService);
  protected readonly workingHours = inject(WorkingHoursService);
  private readonly toasts = inject(ToastService);

  protected readonly languageOptions = LANGUAGE_OPTIONS;
  protected readonly themeOptions = computed<readonly ChoiceOption<ThemePreference>[]>(() => [
    { value: 'SYSTEM', label: this.language.t('theme.system') },
    { value: 'DARK', label: this.language.t('theme.dark') },
    { value: 'LIGHT', label: this.language.t('theme.light') },
  ]);

  /** Only hours that keep the range valid are offered, so a clash cannot be picked. */
  protected readonly startHourOptions = computed(() =>
    this.hourOptions(0, this.workingHours.endHour() - 1),
  );
  protected readonly endHourOptions = computed(() =>
    this.hourOptions(this.workingHours.startHour() + 1, HOURS_PER_DAY),
  );

  private hourOptions(first: number, last: number): ChoiceOption<number>[] {
    const meridiem = { am: this.language.t('calendar.am'), pm: this.language.t('calendar.pm') };
    return Array.from({ length: last - first + 1 }, (_, index) => ({
      value: first + index,
      label: formatClock((first + index) * MINUTES_PER_HOUR, meridiem),
    }));
  }

  protected changeLanguage(language: Language | null): void {
    if (!language || language === this.language.language()) return;
    this.language.setLanguage(language);
    this.toasts.show({ title: this.language.t('toast.languageSaved'), tone: 'success' });
  }

  protected changeTheme(preference: ThemePreference | null): void {
    if (!preference || preference === this.theme.preference()) return;
    this.theme.setPreference(preference);
    this.toasts.show({ title: this.language.t('toast.themeSaved'), tone: 'success' });
  }
}
