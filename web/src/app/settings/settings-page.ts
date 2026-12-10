import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Language } from '../i18n/language';
import { LanguageService } from '../i18n/language.service';
import { ThemePreference, ThemeService } from '../theme/theme.service';
import { Button } from '../ui/button/button';
import { Card } from '../ui/card/card';
import { ChoiceOption } from '../ui/choice-option';
import { SettingRow } from '../ui/setting-row/setting-row';
import { ToastService } from '../ui/toast/toast.service';
import { LinearCard } from './linear-card';

/** Language names are never translated: each one is written in its own language. */
const LANGUAGE_OPTIONS: readonly ChoiceOption<Language>[] = [
  { value: 'EN', label: 'English' },
  { value: 'ES', label: 'Español' },
];

@Component({
  selector: 'app-settings-page',
  imports: [Button, Card, LinearCard, RouterLink, SettingRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './settings-page.css',
  template: `
    <h1>{{ language.t('nav.settings') }}</h1>
    <app-card [heading]="language.t('settings.general')">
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
      <app-setting-row [label]="language.t('settings.eventTypes')">
        <a app-button size="sm" routerLink="/customize">{{ language.t('common.customize') }}</a>
      </app-setting-row>
    </app-card>
    <app-linear-card />
  `,
})
export class SettingsPage {
  protected readonly language = inject(LanguageService);
  protected readonly theme = inject(ThemeService);
  private readonly toasts = inject(ToastService);

  protected readonly languageOptions = LANGUAGE_OPTIONS;
  protected readonly themeOptions = computed<readonly ChoiceOption<ThemePreference>[]>(() => [
    { value: 'SYSTEM', label: this.language.t('theme.system') },
    { value: 'DARK', label: this.language.t('theme.dark') },
    { value: 'LIGHT', label: this.language.t('theme.light') },
  ]);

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
