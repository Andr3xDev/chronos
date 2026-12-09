import { Component, inject } from '@angular/core';
import { LanguageService } from '../i18n/language.service';

@Component({
  selector: 'app-calendar-page',
  template: '<h1>{{ language.t("nav.calendar") }}</h1>',
  styleUrl: './calendar-page.css',
})
export class CalendarPage {
  protected readonly language = inject(LanguageService);
}
