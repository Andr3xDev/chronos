import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { interpolate } from '../i18n/interpolate';
import { LanguageService } from '../i18n/language.service';
import { Button } from '../ui/button/button';
import { Dialog } from '../ui/dialog/dialog';
import { EventEditor } from './editing/event-editor';
import { EventPopover } from './editing/event-popover';
import { TimeGrid } from './grid/time-grid';
import { CalendarToolbar } from './toolbar/calendar-toolbar';

@Component({
  selector: 'app-calendar-page',
  imports: [Button, CalendarToolbar, Dialog, EventPopover, TimeGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-calendar-toolbar />
    <div class="row">
      <div class="card">
        <app-time-grid />
      </div>
    </div>
    <app-event-popover />
    <app-dialog
      alert
      [open]="editor.deleteTarget() !== null"
      [heading]="deleteHeading()"
      [description]="language.t('editor.deleteDescription')"
      (openChange)="onDeleteOpenChange($event)"
    >
      <button app-button slot="actions" (click)="editor.cancelDelete()">
        {{ language.t('editor.cancel') }}
      </button>
      <button app-button slot="actions" variant="danger" (click)="editor.confirmDelete()">
        {{ language.t('editor.deleteConfirm') }}
      </button>
    </app-dialog>
  `,
  styleUrl: './calendar-page.css',
})
export class CalendarPage {
  protected readonly editor = inject(EventEditor);
  protected readonly language = inject(LanguageService);

  protected readonly deleteHeading = computed(() => {
    const id = this.editor.deleteTarget();
    const title = this.editor.displayedEvents().find((event) => event.id === id)?.title ?? '';
    return interpolate(this.language.t('editor.deleteHeading'), { title });
  });

  protected onDeleteOpenChange(open: boolean): void {
    if (!open) this.editor.cancelDelete();
  }
}
