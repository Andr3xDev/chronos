import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LanguageService } from './i18n/language.service';
import { TopBar } from './shell/top-bar';
import { KeyboardShortcuts } from './shortcuts/keyboard-shortcuts';
import { ShortcutHelp } from './shortcuts/shortcut-help';
import { ShortcutHelpDialog } from './shortcuts/shortcut-help-dialog';
import { ToastRegion } from './ui/toast/toast-region';

@Component({
  imports: [RouterOutlet, ShortcutHelpDialog, ToastRegion, TopBar],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:keydown)': 'shortcuts.handle($event)' },
})
export class App {
  protected readonly language = inject(LanguageService);
  protected readonly shortcuts = inject(KeyboardShortcuts);
  protected readonly help = inject(ShortcutHelp);
}
