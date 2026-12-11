import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { LanguageService } from '../i18n/language.service';
import { ShortcutHelp } from '../shortcuts/shortcut-help';
import { Icon } from '../ui/icon/icon';
import { IconButton } from '../ui/icon-button/icon-button';

/** Customize is a subpage of Settings, so both keep the Settings link current. */
const SETTINGS_PATHS = ['/settings', '/customize'];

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
  private readonly router = inject(Router);

  protected readonly settingsCurrent = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.onSettingsPath()),
    ),
    { initialValue: this.onSettingsPath() },
  );

  private onSettingsPath(): boolean {
    return SETTINGS_PATHS.some((path) =>
      this.router.isActive(path, {
        paths: 'subset',
        queryParams: 'ignored',
        fragment: 'ignored',
        matrixParams: 'ignored',
      }),
    );
  }
}
