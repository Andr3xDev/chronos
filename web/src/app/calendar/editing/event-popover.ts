import { CdkConnectedOverlay, OverlayContainer } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  afterRenderEffect,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { BlockStyleStore } from '../../block-style/block-style-store';
import { LOCALE_BY_LANGUAGE } from '../../i18n/language';
import { LanguageService } from '../../i18n/language.service';
import { Button } from '../../ui/button/button';
import { ChoiceOption } from '../../ui/choice-option';
import { DatePicker } from '../../ui/date-picker/date-picker';
import { IsoDate } from '../../ui/date-picker/plain-date';
import { IconButton } from '../../ui/icon-button/icon-button';
import { isTopmostOverlay } from '../../ui/overlay-stack';
import { OVERLAYS_BY_Z_INDEX, injectSidePopoverConfig } from '../../ui/popover';
import { Select } from '../../ui/select/select';
import { TextField } from '../../ui/text-field/text-field';
import { TimeField } from '../../ui/time-field/time-field';
import { CalendarState } from '../calendar-state';
import { EventType, MAX_TITLE_LENGTH } from '../events/event.model';
import { EventLinks } from '../links/event-links';
import { formatClock } from '../time/format-time';
import { datePickerLabels } from './date-picker-labels';
import { EventEditor } from './event-editor';
import {
  EventTimes,
  dateOf,
  endMinuteOf,
  endsNextDay,
  isoTimes,
  resolveDate,
  resolveEnd,
  resolveStart,
  startMinuteOf,
} from './event-times';

export const TITLE_DEBOUNCE_MS = 600;
const EVENT_TYPES: readonly EventType[] = ['EVENT', 'MEETING'];
/** Clicks here belong to something layered over or beside the popover, never to "outside". */
const OWN_LAYERS_SELECTOR = '.cdk-overlay-pane, .cdk-overlay-backdrop, .nt-toast-region';

interface PendingTitle {
  readonly id: string;
  readonly text: string;
  readonly timer: ReturnType<typeof setTimeout>;
}

/**
 * The popover of the draft or event the editor has open, placed beside its block. It shows the
 * editor's displayed event, never a copy, so a reverted save updates the fields; only what the
 * person is typing is kept. Closing always goes through `EventEditor.requestClose`.
 */
@Component({
  selector: 'app-event-popover',
  imports: [
    Button,
    CdkConnectedOverlay,
    DatePicker,
    EventLinks,
    IconButton,
    Select,
    TextField,
    TimeField,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [OVERLAYS_BY_Z_INDEX],
  styleUrl: './event-popover.css',
  templateUrl: './event-popover.html',
})
export class EventPopover {
  protected readonly editor = inject(EventEditor);
  protected readonly language = inject(LanguageService);
  private readonly state = inject(CalendarState);
  private readonly blockStyle = inject(BlockStyleStore);
  private readonly document = inject(DOCUMENT);
  private readonly overlayContainer = inject(OverlayContainer);

  protected readonly maxTitleLength = MAX_TITLE_LENGTH;
  protected readonly overlayConfig = injectSidePopoverConfig();
  protected readonly origin = signal<HTMLElement | null>(null);

  private readonly titleField = viewChild<TextField>('titleField');
  private readonly startField = viewChild<TimeField>('startField');
  private readonly endField = viewChild<TimeField>('endField');

  protected readonly event = computed(() => {
    const id = this.editor.popoverId();
    return id === null ? undefined : this.editor.displayedEvents().find((e) => e.id === id);
  });
  protected readonly heading = computed(() =>
    this.language.t(this.event()?.draft ? 'calendar.newEvent' : 'editor.editHeading'),
  );
  protected readonly typeOptions = computed<ChoiceOption<EventType>[]>(() =>
    EVENT_TYPES.map((type) => ({
      value: type,
      label: this.blockStyle.typeName(type),
    })),
  );
  protected readonly formatTime = computed(() => {
    const meridiem = { am: this.language.t('calendar.am'), pm: this.language.t('calendar.pm') };
    return (minute: number) => formatClock(minute, meridiem);
  });
  protected readonly locale = computed(() => LOCALE_BY_LANGUAGE[this.language.language()]);
  protected readonly datePickerLabels = computed(() =>
    datePickerLabels((key) => this.language.t(key)),
  );

  protected readonly date = computed(() => dateOf(Date.parse(this.event()?.start ?? '')));
  protected readonly startMinute = computed(() =>
    startMinuteOf(Date.parse(this.event()?.start ?? '')),
  );
  protected readonly endMinute = computed(() => endMinuteOf(Date.parse(this.event()?.end ?? '')));
  protected readonly nextDay = computed(() => {
    const current = this.event();
    return !!current && endsNextDay(Date.parse(current.start), Date.parse(current.end));
  });

  /** What the person types; the saved title replaces it unless the field is focused with edited text. */
  protected readonly titleText = linkedSignal<{ id: string | null; title: string }, string>({
    source: () => ({ id: this.event()?.id ?? null, title: this.event()?.title ?? '' }),
    computation: (source, previous) =>
      previous &&
      previous.source.id === source.id &&
      this.titleFocused &&
      previous.value !== previous.source.title
        ? previous.value
        : source.title,
  });

  private titleFocused = false;
  private pendingTitle: PendingTitle | null = null;
  private focusedPopoverId: string | null = null;
  private removeEscapeListener: (() => void) | null = null;

  constructor() {
    this.editor.registerFlush(() => this.flush());
    inject(DestroyRef).onDestroy(() => {
      this.flushTitle();
      this.editor.registerFlush(null);
      this.editor.setOriginPresent(false);
      this.stopListeningForEscape();
    });

    afterRenderEffect(() => {
      const id = this.editor.popoverId();
      this.editor.displayedEvents();
      this.state.days();
      const element =
        id === null
          ? null
          : this.document.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(id)}"]`);
      this.origin.set(element);
      this.editor.setOriginPresent(element !== null);
    });

    afterRenderEffect(() => {
      const id = this.editor.popoverId();
      const title = this.titleField();
      if (id === null || !this.editor.popoverOpen()) {
        this.focusedPopoverId = null;
        return;
      }
      if (!title || this.focusedPopoverId === id) return;
      this.focusedPopoverId = id;
      title.focus();
    });
  }

  protected enterTitle(): void {
    this.titleFocused = true;
  }

  protected leaveTitle(): void {
    this.titleFocused = false;
    this.flushTitle();
    this.restoreBlankTitle();
  }

  protected typeTitle(text: string): void {
    this.titleText.set(text);
    const current = this.event();
    if (!current) return;
    if (current.draft) {
      this.editor.change(current.id, { title: text });
      return;
    }
    this.cancelPendingTitle();
    // The id and text are captured now so a late timer can never write to another event.
    this.pendingTitle = {
      id: current.id,
      text,
      timer: setTimeout(() => this.flushTitle(), TITLE_DEBOUNCE_MS),
    };
  }

  protected changeType(type: EventType | null): void {
    const current = this.event();
    if (current && type !== null && type !== current.type) this.editor.change(current.id, { type });
  }

  protected changeDate(date: IsoDate | null): void {
    const current = this.event();
    if (!current || date === null || date === this.date()) return;
    this.applyTimes(current.id, resolveDate(current, date));
    this.state.reveal(date);
  }

  protected changeStart(minute: number | null): void {
    const current = this.event();
    if (current && minute !== null) this.applyTimes(current.id, resolveStart(current, minute));
  }

  protected changeEnd(minute: number | null): void {
    const current = this.event();
    if (current && minute !== null) {
      this.applyTimes(current.id, resolveEnd(Date.parse(current.start), minute));
    }
  }

  /** Capture phase, because Angular Aria widgets stop every Escape that reaches them. */
  protected listenForEscape(overlay: CdkConnectedOverlay): void {
    this.stopListeningForEscape();
    const element = overlay.overlayRef.overlayElement;
    const onKeydown = (event: KeyboardEvent): void => {
      if (
        event.key !== 'Escape' ||
        !isTopmostOverlay(this.overlayContainer.getContainerElement(), element)
      ) {
        return;
      }
      event.stopPropagation();
      this.editor.requestClose('KEYBOARD');
    };
    element.addEventListener('keydown', onKeydown, true);
    this.removeEscapeListener = () => element.removeEventListener('keydown', onKeydown, true);
  }

  protected stopListeningForEscape(): void {
    this.removeEscapeListener?.();
    this.removeEscapeListener = null;
  }

  protected closeOnOutsideClick(event: MouseEvent): void {
    const target = event.target as Element;
    if (
      this.origin()?.contains(target) ||
      target.closest(OWN_LAYERS_SELECTOR) ||
      this.editor.deleteTarget() !== null
    ) {
      return;
    }
    this.editor.requestClose('OUTSIDE');
  }

  /** What `EventEditor.requestClose` runs first: the pending title and any time text not yet committed. */
  private flush(): void {
    this.flushTitle();
    this.restoreBlankTitle();
    this.startField()?.commit();
    this.endField()?.commit();
  }

  private flushTitle(): void {
    const pending = this.pendingTitle;
    if (!pending) return;
    clearTimeout(pending.timer);
    this.pendingTitle = null;
    if (pending.text.trim() !== '') this.editor.change(pending.id, { title: pending.text });
  }

  private cancelPendingTitle(): void {
    if (this.pendingTitle) clearTimeout(this.pendingTitle.timer);
    this.pendingTitle = null;
  }

  /** A saved event keeps its title: blank text goes back to it instead of being sent. */
  private restoreBlankTitle(): void {
    const current = this.event();
    if (current && !current.draft && this.titleText().trim() === '') {
      this.titleText.set(current.title);
    }
  }

  private applyTimes(id: string, times: EventTimes): void {
    this.editor.change(id, isoTimes(times));
  }
}
