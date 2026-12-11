import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { interpolate } from '../i18n/interpolate';
import { LanguageService } from '../i18n/language.service';
import { LinearItemLink } from '../linear/linear-item.model';
import { LinearPanel } from '../linear/panel/linear-panel';
import { KeyboardShortcuts } from '../shortcuts/keyboard-shortcuts';
import { ShortcutHelp } from '../shortcuts/shortcut-help';
import { Button } from '../ui/button/button';
import { todayIso } from '../ui/date-picker/plain-date';
import { Dialog } from '../ui/dialog/dialog';
import { CalendarState } from './calendar-state';
import { Clock } from './clock';
import { CompactLayout } from './compact-layout';
import { EventEditor } from './editing/event-editor';
import { EventPopover } from './editing/event-popover';
import { CalendarEvents } from './events/calendar-events';
import { TimeGrid } from './grid/time-grid';
import { CalendarHighlight } from './highlight/calendar-highlight';
import { linkKey } from '../linear/link-key';
import { scheduledHoursByLink } from './links/scheduled-hours';
import { ItemScheduler } from './schedule/item-scheduler';
import { CalendarToolbar } from './toolbar/calendar-toolbar';

@Component({
  selector: 'app-calendar-page',
  imports: [Button, CalendarToolbar, Dialog, EventPopover, LinearPanel, TimeGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-calendar-toolbar />
    <div class="row" [class.row--compact]="layout.compact()">
      <div class="card">
        <app-time-grid />
      </div>
      @if (state.panelOpen()) {
        <app-linear-panel
          [todayIso]="todayIso()"
          [scheduled]="scheduledByKey()"
          [highlightedKeys]="highlight.hoveredKeys()"
          [scheduleBusy]="scheduler.busy()"
          (itemHover)="hoverItem($event)"
          (scheduleItem)="scheduler.schedule($event)"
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
  host: { '(document:keydown.escape)': 'closeOverlayPanel($event)' },
})
export class CalendarPage {
  protected readonly layout = inject(CompactLayout);
  private readonly help = inject(ShortcutHelp);
  protected readonly editor = inject(EventEditor);
  protected readonly language = inject(LanguageService);
  protected readonly state = inject(CalendarState);
  private readonly injector = inject(Injector);
  private readonly shortcuts = inject(KeyboardShortcuts);
  private readonly panel = viewChild(LinearPanel);
  private readonly clock = inject(Clock);
  private readonly events = inject(CalendarEvents);
  protected readonly highlight = inject(CalendarHighlight);
  protected readonly scheduler = inject(ItemScheduler);

  protected readonly todayIso = computed(() => todayIso(this.clock.now()));
  /** Saved events only: a draft or a drag preview must not move the hours. */
  protected readonly scheduledByKey = computed(() =>
    scheduledHoursByLink(this.events.rangeEvents()),
  );

  protected readonly deleteHeading = computed(() => {
    const id = this.editor.deleteTarget();
    const title = this.editor.displayedEvents().find((event) => event.id === id)?.title ?? '';
    return interpolate(this.language.t('editor.deleteHeading'), { title });
  });

  constructor() {
    const unregister = this.shortcuts.register({
      handlers: {
        PREVIOUS: () => this.state.previous(),
        NEXT: () => this.state.next(),
        TODAY: () => this.state.goToToday(),
        WEEK: () => this.state.setView('WEEK'),
        THREE_DAYS: () => this.state.setView('THREE_DAYS'),
        NEW_EVENT: () => this.editor.createFromSlot(),
        FOCUS_PANEL: () => this.focusPanel(),
        ZOOM_IN: () => this.state.zoomIn(),
        ZOOM_OUT: () => this.state.zoomOut(),
      },
      isBlocked: () =>
        this.editor.popoverOpen() ||
        this.editor.deleteTarget() !== null ||
        this.editor.dragPreview() !== null,
    });
    inject(DestroyRef).onDestroy(() => {
      unregister();
      this.highlight.unhover();
    });
  }

  protected hoverItem(link: LinearItemLink | null): void {
    if (link) this.highlight.hover([linkKey(link)]);
    else this.highlight.unhover();
  }

  /** Esc closes the overlay panel unless a popover, dialog or menu above it took the key. */
  protected closeOverlayPanel(event: Event): void {
    const layerOpen =
      this.editor.popoverOpen() ||
      this.editor.deleteTarget() !== null ||
      this.help.isOpen() ||
      event.defaultPrevented;
    if (this.layout.compact() && this.state.panelOpen() && !layerOpen) this.state.togglePanel();
  }

  protected onDeleteOpenChange(open: boolean): void {
    if (!open) this.editor.cancelDelete();
  }

  /** The panel is created by the `@if`, so it exists only after the next render. */
  private focusPanel(): void {
    if (!this.state.panelOpen()) this.state.togglePanel();
    afterNextRender(() => this.panel()?.focus(), { injector: this.injector });
  }
}
