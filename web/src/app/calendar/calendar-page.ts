import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject } from '@angular/core';
import { interpolate } from '../i18n/interpolate';
import { LanguageService } from '../i18n/language.service';
import { LinearItemLink } from '../linear/linear-item.model';
import { LinearPanel } from '../linear/panel/linear-panel';
import { Button } from '../ui/button/button';
import { todayIso } from '../ui/date-picker/plain-date';
import { Dialog } from '../ui/dialog/dialog';
import { hasOpenOverlay } from '../ui/overlay-stack';
import { CalendarState } from './calendar-state';
import { Clock } from './clock';
import { EventEditor } from './editing/event-editor';
import { EventPopover } from './editing/event-popover';
import { mapRootKey, type RootCommand } from './editing/root-keys';
import { CalendarEvents } from './events/calendar-events';
import { TimeGrid } from './grid/time-grid';
import { CalendarHighlight } from './highlight/calendar-highlight';
import { linkKey } from '../linear/link-key';
import { scheduledHoursByLink } from './links/scheduled-hours';
import { CalendarToolbar } from './toolbar/calendar-toolbar';

@Component({
  selector: 'app-calendar-page',
  imports: [Button, CalendarToolbar, Dialog, EventPopover, LinearPanel, TimeGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-calendar-toolbar />
    <div class="row">
      <div class="card">
        <app-time-grid />
      </div>
      @if (state.panelOpen()) {
        <app-linear-panel
          [todayIso]="todayIso()"
          [scheduled]="scheduledByKey()"
          [highlightedKeys]="highlight.hoveredKeys()"
          (itemHover)="hoverItem($event)"
        />
      }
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
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class CalendarPage {
  protected readonly editor = inject(EventEditor);
  protected readonly language = inject(LanguageService);
  protected readonly state = inject(CalendarState);
  private readonly overlayContainer = inject(OverlayContainer);
  private readonly clock = inject(Clock);
  private readonly events = inject(CalendarEvents);
  protected readonly highlight = inject(CalendarHighlight);

  protected readonly todayIso = computed(() => todayIso(this.clock.now()));
  /** Saved events only: a draft or a drag preview must not move the hours. */
  protected readonly scheduledByKey = computed(() => scheduledHoursByLink(this.events.events()));

  private readonly runCommand: Record<RootCommand, () => void> = {
    PREVIOUS: () => this.state.previous(),
    NEXT: () => this.state.next(),
    TODAY: () => this.state.goToToday(),
    WEEK: () => this.state.setView('WEEK'),
    THREE_DAYS: () => this.state.setView('THREE_DAYS'),
    ZOOM_IN: () => this.state.zoomIn(),
    ZOOM_OUT: () => this.state.zoomOut(),
    NEW_EVENT: () => this.editor.createFromSlot(),
  };

  protected readonly deleteHeading = computed(() => {
    const id = this.editor.deleteTarget();
    const title = this.editor.displayedEvents().find((event) => event.id === id)?.title ?? '';
    return interpolate(this.language.t('editor.deleteHeading'), { title });
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.highlight.unhover());
  }

  protected hoverItem(link: LinearItemLink | null): void {
    if (link) this.highlight.hover([linkKey(link)]);
    else this.highlight.unhover();
  }

  protected onDeleteOpenChange(open: boolean): void {
    if (!open) this.editor.cancelDelete();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const command = mapRootKey(event);
    if (!command || this.isBusy()) return;
    event.preventDefault();
    this.runCommand[command]();
  }

  private isBusy(): boolean {
    return (
      this.editor.popoverId() !== null ||
      this.editor.deleteTarget() !== null ||
      this.editor.dragPreview() !== null ||
      hasOpenOverlay(this.overlayContainer.getContainerElement())
    );
  }
}
