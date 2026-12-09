import { Component, inject } from '@angular/core';
import { LanguageService } from '../i18n/language.service';

@Component({
  selector: 'app-customize-page',
  template: '<h1>{{ language.t("common.customize") }}</h1>',
})
export class CustomizePage {
  protected readonly language = inject(LanguageService);
}
