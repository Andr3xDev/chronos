import { Component, inject } from '@angular/core';
import { LanguageService } from '../i18n/language.service';

@Component({
  selector: 'app-customize-page',
  template: '<h1>{{ language.t("common.customize") }}</h1>',
  styleUrl: './customize-page.css',
})
export class CustomizePage {
  protected readonly language = inject(LanguageService);
}
