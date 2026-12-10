import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslationKey } from '../i18n/en';
import { LanguageService } from '../i18n/language.service';
import { Button } from '../ui/button/button';
import { Dialog } from '../ui/dialog/dialog';
import { Keycap } from '../ui/keycap/keycap';
import { FOCUSED_EVENT_HELP_ROWS, HelpRow, calendarHelpRows } from './help-rows';
import { ShortcutHelp } from './shortcut-help';

interface HelpGroup {
  readonly titleKey: TranslationKey;
  readonly rows: readonly HelpRow[];
}

const HELP_GROUPS: readonly HelpGroup[] = [
  { titleKey: 'shortcuts.group.calendar', rows: calendarHelpRows() },
  { titleKey: 'shortcuts.group.focusedEvent', rows: FOCUSED_EVENT_HELP_ROWS },
];

@Component({
  selector: 'app-shortcut-help-dialog',
  imports: [Button, Dialog, Keycap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shortcut-help-dialog.html',
  styleUrl: './shortcut-help-dialog.css',
})
export class ShortcutHelpDialog {
  protected readonly help = inject(ShortcutHelp);
  protected readonly language = inject(LanguageService);
  protected readonly groups = HELP_GROUPS;

  protected onOpenChange(open: boolean): void {
    if (!open) this.help.close();
  }
}
