import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LanguageService } from '../i18n/language.service';
import { ShortcutHelp } from '../shortcuts/shortcut-help';
import { Icon } from '../ui/icon/icon';
import { IconButton } from '../ui/icon-button/icon-button';

@Component({
  selector: 'app-top-bar',
  imports: [Icon, IconButton, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './top-bar.html',
  styleUrl: './top-bar.css',
})
export class TopBar {
  protected readonly language = inject(LanguageService);
  protected readonly help = inject(ShortcutHelp);
}
