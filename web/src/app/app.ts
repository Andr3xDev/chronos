import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LanguageService } from './i18n/language.service';
import { TopBar } from './shell/top-bar';
import { ToastRegion } from './ui/toast/toast-region';

@Component({
  imports: [RouterOutlet, ToastRegion, TopBar],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly language = inject(LanguageService);
}
