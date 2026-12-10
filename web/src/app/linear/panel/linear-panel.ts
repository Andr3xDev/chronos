import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { linkKey } from '../link-key';
import { ScheduledHours } from './scheduled-hours-format';
import { BlockStyleStore } from '../../block-style/block-style-store';
import { interpolate } from '../../i18n/interpolate';
import { LOCALE_BY_LANGUAGE } from '../../i18n/language';
import { LanguageService } from '../../i18n/language.service';
import { Button } from '../../ui/button/button';
import { ChoiceOption } from '../../ui/choice-option';
import { IsoDate } from '../../ui/date-picker/plain-date';
import { Icon } from '../../ui/icon/icon';
import { IconButton } from '../../ui/icon-button/icon-button';
import { Notice } from '../../ui/notice/notice';
import { Segmented } from '../../ui/segmented/segmented';
import { Select } from '../../ui/select/select';
import { Skeleton } from '../../ui/skeleton/skeleton';
import { LinearItems } from '../linear-items';
import { LinearItem, LinearItemLink, LinkKind } from '../linear-item.model';
import { DIMENSIONS_BY_KIND, FilterDimension, applyFilter, filterValues } from './item-filter';
import { SORT_KEYS, SortKey, sortItems } from './item-sort';
import { LinearItemRow } from './linear-item-row';
import { shouldRefetchOnReturn } from './return-trigger';

const POLL_INTERVAL_MS = 5 * 60 * 1000;
const KINDS: readonly LinkKind[] = ['ISSUE', 'PROJECT', 'INITIATIVE'];
const NO_DIMENSION = 'NONE';
const SKELETON_ROWS = [0, 1, 2, 3];
const NO_SCHEDULED: ReadonlyMap<string, ScheduledHours> = new Map();
const NO_KEYS: ReadonlySet<string> = new Set();

type DimensionChoice = FilterDimension | typeof NO_DIMENSION;

/** The Linear side panel of the calendar. Its fetch triggers live and die with the component. */
@Component({
  selector: 'app-linear-panel',
  imports: [
    Button,
    Icon,
    IconButton,
    LinearItemRow,
    Notice,
    RouterLink,
    Segmented,
    Select,
    Skeleton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './linear-panel.css',
  templateUrl: './linear-panel.html',
})
export class LinearPanel {
  /** The app-zone day from the calendar clock; rows use it to mark overdue dates. */
  readonly todayIso = input.required<IsoDate>();
  /** Hours of linked events in view, by `linkKey`. */
  readonly scheduled = input<ReadonlyMap<string, ScheduledHours>>(NO_SCHEDULED);
  /** Keys of the items a hovered block links; those rows are highlighted. */
  readonly highlightedKeys = input<ReadonlySet<string>>(NO_KEYS);
  /** The item under the pointer, or null once it leaves. */
  readonly itemHover = output<LinearItemLink | null>();
  /** True while a schedule request is in flight; every row's button is disabled. */
  readonly scheduleBusy = input(false);
  /** A row's schedule button was activated. */
  readonly scheduleItem = output<LinearItem>();

  protected readonly linkKey = linkKey;

  protected readonly language = inject(LanguageService);
  protected readonly linear = inject(LinearItems);
  protected readonly blockStyle = inject(BlockStyleStore);
  private readonly segmented = viewChild.required(Segmented);

  protected readonly skeletonRows = SKELETON_ROWS;
  protected readonly kind = signal<LinkKind>('ISSUE');
  protected readonly sort = signal<SortKey>('DUE');
  protected readonly filtersOpen = signal(false);
  protected readonly dimension = signal<FilterDimension | null>(null);
  protected readonly value = signal<string | null>(null);

  /** The chosen value, or null once a poll removed it from the list. */
  protected readonly activeValue = computed(() =>
    this.values().includes(this.value() ?? '') ? this.value() : null,
  );
  protected readonly filterActive = computed(
    () => this.dimension() !== null && this.activeValue() !== null,
  );
  /** Filtering and refreshing make no sense without a list to work on. */
  protected readonly locked = computed(() => {
    const status = this.linear.status();
    return status === 'DISCONNECTED' || status === 'ERROR';
  });

  private readonly locale = computed(() => LOCALE_BY_LANGUAGE[this.language.language()]);
  private readonly itemsOfKind = computed(() =>
    this.linear.items().filter((item) => item.link.kind === this.kind()),
  );
  private readonly values = computed(() => {
    const dimension = this.dimension();
    return dimension ? filterValues(this.itemsOfKind(), dimension, this.locale()) : [];
  });

  protected readonly visibleItems = computed(() =>
    sortItems(
      applyFilter(this.itemsOfKind(), this.dimension(), this.activeValue()),
      this.sort(),
      this.locale(),
    ),
  );
  protected readonly truncatedText = computed(() =>
    interpolate(this.language.t('linear.truncated'), { n: this.linear.items().length }),
  );

  protected readonly kindOptions = computed<ChoiceOption<LinkKind>[]>(() =>
    KINDS.map((kind) => ({ value: kind, label: this.language.t(`linear.segment.${kind}`) })),
  );
  protected readonly sortOptions = computed<ChoiceOption<SortKey>[]>(() =>
    SORT_KEYS.map((key) => ({ value: key, label: this.language.t(`linear.sort.${key}`) })),
  );
  protected readonly dimensionOptions = computed<ChoiceOption<DimensionChoice>[]>(() => [
    { value: NO_DIMENSION, label: this.language.t('linear.filter.none') },
    ...DIMENSIONS_BY_KIND[this.kind()].map((dimension) => ({
      value: dimension,
      label: this.language.t(`linear.dimension.${dimension}`),
    })),
  ]);
  protected readonly valueOptions = computed<ChoiceOption[]>(() =>
    this.values().map((value) => ({ value, label: value })),
  );
  protected readonly dimensionChoice = computed<DimensionChoice>(
    () => this.dimension() ?? NO_DIMENSION,
  );
  protected readonly hasDimensions = computed(() => DIMENSIONS_BY_KIND[this.kind()].length > 0);

  /** The key of the hovered row; a row removed under the pointer never fires `pointerleave`. */
  private hoveredKey: string | null = null;

  constructor() {
    const document = inject(DOCUMENT);
    this.linear.fetch();

    effect(() => {
      const visible = this.visibleItems();
      if (this.hoveredKey && !visible.some((item) => linkKey(item.link) === this.hoveredKey)) {
        this.setHovered(null);
      }
    });

    const poll = setInterval(() => {
      if (!document.hidden) this.linear.fetch();
    }, POLL_INTERVAL_MS);
    let lastReturnAt: number | null = null;
    const refetchOnReturn = () => {
      const now = Date.now();
      if (!shouldRefetchOnReturn(document.hidden, now, lastReturnAt)) return;
      lastReturnAt = now;
      this.linear.fetch();
    };
    const view = document.defaultView;
    view?.addEventListener('focus', refetchOnReturn);
    document.addEventListener('visibilitychange', refetchOnReturn);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(poll);
      view?.removeEventListener('focus', refetchOnReturn);
      document.removeEventListener('visibilitychange', refetchOnReturn);
    });
  }

  protected setHovered(link: LinearItemLink | null): void {
    this.hoveredKey = link && linkKey(link);
    this.itemHover.emit(link);
  }

  /** Moves focus to the segmented control; always present, whatever the state. */
  focus(): void {
    this.segmented().focus();
  }

  protected setKind(kind: LinkKind | null): void {
    if (!kind) return;
    this.kind.set(kind);
    this.dimension.set(null);
    this.value.set(null);
  }

  protected setSort(sort: SortKey | null): void {
    if (sort) this.sort.set(sort);
  }

  /** A new dimension starts on its first value, like the mock. */
  protected setDimension(choice: DimensionChoice | null): void {
    const dimension = choice === NO_DIMENSION ? null : choice;
    this.dimension.set(dimension);
    this.value.set(this.values()[0] ?? null);
  }

  protected setValue(value: string | null): void {
    if (value !== null) this.value.set(value);
  }
}
