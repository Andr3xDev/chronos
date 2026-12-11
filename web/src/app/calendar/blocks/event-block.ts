import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { colorMark, colorSurface } from '../../block-style/block-style-defaults';
import { BlockStyleStore } from '../../block-style/block-style-store';
import { TranslationKey } from '../../i18n/en';
import { interpolate } from '../../i18n/interpolate';
import { LanguageService } from '../../i18n/language.service';
import { parseIsoDate, weekdayOf } from '../../ui/date-picker/plain-date';
import { Icon } from '../../ui/icon/icon';
import { Tooltip } from '../../ui/tooltip/tooltip';
import { CalendarState } from '../calendar-state';
import { applyBlockCommand, mapBlockKey } from '../editing/block-keys';
import { EventEditor } from '../editing/event-editor';
import { isoTimes } from '../editing/event-times';
import { minutesToPx } from '../grid/grid-geometry';
import { CalendarHighlight, isBlockHighlighted } from '../highlight/calendar-highlight';
import { linkKey } from '../../linear/link-key';
import { formatBookedRange, formatClock } from '../time/format-time';
import { localDayIso, minuteOfDay } from '../time/zone-time';
import { blockColor } from './block-colors';
import {
  BLOCK_GAP_PX,
  LaneSegment,
  Placement,
  blockHeightPx,
  blockIcons,
  sizeMode,
  titleLines,
} from './block-layout';

/** One day's part of an event. The grid positions it; this draws it and names it. */
@Component({
  selector: 'app-event-block',
  imports: [Icon, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './event-block.css',
  templateUrl: './event-block.html',
  host: {
    '[class]': 'hostClasses()',
    '(pointerenter)': 'hoverLinks()',
    '(pointerleave)': 'unhoverLinks()',
    '[attr.data-event-id]': 'event().id',
    '[attr.data-draft]': 'isDraft() ? "" : null',
    '[style.top.px]': 'top()',
    '[style.height.px]': 'height()',
    '[style.--block-left]': 'placement().leftPct + "%"',
    '[style.--block-width]': 'placement().widthPct + "%"',
    '[style.--title-lines]': 'lines()',
    '[style.--block-surface]': 'surface()',
    '[style.z-index]': 'placement().zIndex',
  },
})
export class EventBlock {
  private readonly language = inject(LanguageService);
  private readonly editor = inject(EventEditor);
  private readonly state = inject(CalendarState);
  private readonly blockStyle = inject(BlockStyleStore);
  protected readonly highlight = inject(CalendarHighlight);
  /** Whether this block set the shared hover; a removed block must not clear another one's. */
  private hovering = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.hovering) this.highlight.unhover();
    });
    // The flash lasts from the first render, which may come after a range reload.
    effect(() => {
      const { id } = this.event();
      if (this.highlight.pendingFlashId() === id) untracked(() => this.highlight.flashStarted(id));
    });
  }

  readonly segment = input.required<LaneSegment>();
  readonly placement = input.required<Placement>();
  readonly hourHeight = input.required<number>();

  protected readonly event = computed(() => this.segment().event);
  /** A draft has no saved event behind it: it is edited only in the popover. */
  protected readonly isDraft = computed(() => this.event().draft === true);
  /** The bottom edge is the resize handle, so a segment cut at midnight has none. */
  protected readonly resizable = computed(() => !this.isDraft() && !this.segment().continuesAfter);
  private readonly drawnHeight = computed(() => blockHeightPx(this.segment(), this.hourHeight()));
  protected readonly size = computed(() => sizeMode(this.drawnHeight()));
  /** A cascaded block overlaps others, so its title stays on one line. */
  protected readonly lines = computed(() =>
    this.placement().inCascade ? 1 : titleLines(this.drawnHeight()),
  );
  protected readonly title = computed(
    () => this.event().title || this.language.t('calendar.block.untitled'),
  );
  protected readonly icons = computed(() =>
    blockIcons(this.size(), this.placement().inCascade, this.event()),
  );
  /** The people icon keeps the type color even on a linked (accent) surface, so the type still reads. */
  protected readonly peopleColor = computed(() =>
    colorMark(this.blockStyle.typeColor(this.event().type)),
  );
  protected readonly surface = computed(() =>
    colorSurface(blockColor(this.event(), this.blockStyle.settings())),
  );

  protected readonly top = computed(() =>
    minutesToPx(this.segment().startMinute, this.hourHeight()),
  );
  /** The gap sits between blocks, so a cut edge keeps its pixels and meets the midnight line. */
  protected readonly height = computed(
    () => this.drawnHeight() + (this.segment().continuesAfter ? BLOCK_GAP_PX : 0),
  );

  protected readonly hostClasses = computed(() =>
    [
      'block',
      `block--${this.size().toLowerCase()}`,
      this.segment().continuesBefore && 'block--continues-before',
      this.segment().continuesAfter && 'block--continues-after',
      this.placement().ringed && 'block--ringed',
      this.isDraft() && 'block--draft',
      this.editor.popoverId() === this.event().id && 'block--open',
      (isBlockHighlighted(this.event().links, this.highlight.hoveredKeys()) ||
        this.highlight.flashedEventId() === this.event().id) &&
        'block--highlighted',
      (this.icons().link || this.icons().people) && 'block--with-icons',
    ]
      .filter(Boolean)
      .join(' '),
  );

  /** Always about the whole event, never the clipped segment. */
  private readonly startText = computed(() =>
    formatClock(minuteOfDay(Date.parse(this.event().start)), this.meridiem()),
  );
  private readonly endText = computed(() =>
    formatClock(minuteOfDay(Date.parse(this.event().end)), this.meridiem()),
  );
  private readonly rangeText = computed(() => `${this.startText()} – ${this.endText()}`);

  /** The short range (`2:00–3:30 PM`); the accessible name keeps the full one. */
  private readonly shortRangeText = computed(() =>
    formatBookedRange(
      { startMs: Date.parse(this.event().start), endMs: Date.parse(this.event().end) },
      this.meridiem(),
    ),
  );

  /** What the time line shows when it fits whole; the CSS falls back to `timeShortText`, then to nothing. */
  protected readonly timeFullText = computed(() => {
    const { continuesBefore, continuesAfter } = this.segment();
    if (this.size() === 'TINY') return '';
    if (continuesBefore) {
      return continuesAfter ? '' : this.withTime('calendar.block.until', this.endText());
    }
    return this.shortRangeText();
  });

  protected readonly timeShortText = computed(() =>
    this.segment().continuesBefore || this.size() === 'TINY' ? '' : this.startText(),
  );

  protected readonly linkText = computed(() => {
    const { links } = this.event();
    if (links.length === 0) return '';
    return links.length > 1
      ? interpolate(this.language.t('calendar.link.many'), { count: links.length })
      : this.language.t(`calendar.link.${links[0].kind}` as TranslationKey);
  });
  protected readonly peopleText = computed(() => this.language.t('calendar.block.people'));

  protected readonly name = computed(() => {
    const { continuesBefore, continuesAfter } = this.segment();
    const { type } = this.event();
    const title = this.title();
    const day = parseIsoDate(this.segment().day)!;
    const date = interpolate(this.language.t('calendar.date'), {
      weekday: this.language.t(`calendar.weekday.${weekdayOf(day)}` as TranslationKey),
      month: this.language.t(`calendar.month.${day.month}` as TranslationKey),
      day: day.day,
    });
    const name = interpolate(this.language.t('calendar.block.name'), {
      title,
      type: this.blockStyle.typeName(type),
      date,
      range: this.rangeText(),
    });
    return [
      name,
      this.linkText(),
      continuesBefore && this.withTime('calendar.block.from', this.startText()),
      continuesAfter && this.withTime('calendar.block.until', this.endText()),
    ]
      .filter(Boolean)
      .join(', ');
  });

  private readonly meridiem = computed(() => ({
    am: this.language.t('calendar.am'),
    pm: this.language.t('calendar.pm'),
  }));

  protected hoverLinks(): void {
    const { links } = this.event();
    if (links.length === 0) return;
    this.hovering = true;
    this.highlight.hover(links.map(linkKey));
  }

  protected unhoverLinks(): void {
    this.hovering = false;
    this.highlight.unhover();
  }

  protected open(): void {
    if (!this.isDraft()) this.editor.open(this.event().id);
  }

  /** Only keys pressed on the block itself: a key in the popover must never move or delete it. */
  protected onKeydown(event: KeyboardEvent): void {
    if (this.isDraft() || event.target !== event.currentTarget) return;
    const command = mapBlockKey(event);
    if (!command) return;
    event.preventDefault();
    event.stopPropagation();

    const { id } = this.event();
    switch (command.type) {
      case 'OPEN':
        this.editor.open(id);
        return;
      case 'DELETE':
        this.editor.requestDelete(id);
        return;
      default: {
        const times = applyBlockCommand(this.event(), command);
        if (!times) return;
        this.editor.change(id, isoTimes(times));
        this.state.reveal(localDayIso(times.startMs));
        this.editor.focusRequest.set({ target: 'BLOCK', id });
      }
    }
  }

  private withTime(key: TranslationKey, time: string): string {
    return interpolate(this.language.t(key), { time });
  }
}
