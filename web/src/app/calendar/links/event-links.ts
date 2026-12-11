import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  untracked,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LanguageService } from '../../i18n/language.service';
import { LinearApi } from '../../linear/linear-api';
import { LinearItem } from '../../linear/linear-item.model';
import { LinearItems } from '../../linear/linear-items';
import { Combobox } from '../../ui/combobox/combobox';
import { uniqueId } from '../../ui/unique-id';
import { EventEditor } from '../editing/event-editor';
import { EventLink } from '../events/event.model';
import { linkKey } from '../../linear/link-key';
import { buildLinkOptions } from './link-options';
import { LinkRowView } from './link-row';
import { LookupView, buildRows, mergeResolved } from './link-rows';

const NO_ITEMS: ReadonlyMap<string, LinearItem> = new Map();

const byKey = (items: readonly LinearItem[]): ReadonlyMap<string, LinearItem> =>
  new Map(items.map((item) => [linkKey(item.link), item]));

/**
 * The "Linear links" section of the event popover. Links missing from the panel list are looked up
 * once per open; a snapshot keeps panel polls from refetching and a session map keeps found items.
 */
@Component({
  selector: 'app-event-links',
  imports: [Combobox, LinkRowView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './event-links.css',
  template: `
    <section role="group" [attr.aria-labelledby]="headingId">
      <h3 [id]="headingId" class="heading">{{ language.t('links.heading') }}</h3>
      @if (rows().length > 0) {
        <ul>
          @for (row of rows(); track row.key) {
            <li>
              <app-link-row
                [row]="row"
                (remove)="editor.removeLink(eventId(), row.link)"
                (retry)="lookup.reload()"
              />
            </li>
          }
        </ul>
      }
      <app-combobox
        hideLabel
        [label]="language.t('links.addLabel')"
        [options]="options()"
        [placeholder]="placeholder()"
        [emptyText]="emptyText()"
        (valueChange)="add($event)"
      />
    </section>
  `,
})
export class EventLinks {
  readonly eventId = input.required<string>();
  readonly links = input.required<readonly EventLink[]>();

  protected readonly language = inject(LanguageService);
  protected readonly editor = inject(EventEditor);
  private readonly linear = inject(LinearItems);
  private readonly api = inject(LinearApi);
  private readonly combobox = viewChild.required(Combobox);

  protected readonly headingId = uniqueId('links-heading');

  private readonly panelByKey = computed(() => byKey(this.linear.items()));
  /** True once the panel answered, with a list or with a failure; a reload never flips it back. */
  private readonly answered = computed(() => {
    const status = this.linear.status();
    return this.linear.hasLoaded() || status === 'DISCONNECTED' || status === 'ERROR';
  });

  /** A snapshot per open: a panel refresh must not change what is looked up. */
  private readonly lookupTargets = linkedSignal<string, readonly EventLink[]>({
    source: () => `${this.editor.popoverId()}|${this.answered()}`,
    computation: () =>
      untracked(() =>
        this.answered() ? this.links().filter((link) => !this.panelByKey().has(linkKey(link))) : [],
      ),
  });

  protected readonly lookup = rxResource({
    params: () => (this.lookupTargets().length > 0 ? this.lookupTargets() : undefined),
    stream: ({ params }) => this.api.lookup(params),
  });

  private readonly lookupByKey = computed(() =>
    this.lookup.hasValue() ? byKey(this.lookup.value()) : NO_ITEMS,
  );

  /** Items found during this open; an entry is never replaced or removed. */
  private readonly resolvedByKey = linkedSignal<
    {
      popoverId: string | null;
      links: readonly EventLink[];
      panel: ReadonlyMap<string, LinearItem>;
      lookup: ReadonlyMap<string, LinearItem>;
    },
    ReadonlyMap<string, LinearItem>
  >({
    source: () => ({
      popoverId: this.editor.popoverId(),
      links: this.links(),
      panel: this.panelByKey(),
      lookup: this.lookupByKey(),
    }),
    computation: (source, previous) =>
      mergeResolved(
        previous && previous.source.popoverId === source.popoverId ? previous.value : NO_ITEMS,
        source.links,
        source.panel,
        source.lookup,
      ),
  });

  protected readonly rows = computed(() => {
    const status = this.lookup.status();
    const view: LookupView = {
      targets: new Set(this.lookupTargets().map(linkKey)),
      state:
        status === 'error'
          ? 'ERROR'
          : status === 'resolved'
            ? 'READY'
            : status === 'idle'
              ? 'IDLE'
              : 'LOADING',
      answered: this.answered(),
      itemsByKey: this.lookupByKey(),
    };
    return buildRows(this.links(), this.resolvedByKey(), this.panelByKey(), view);
  });

  protected readonly options = computed(() =>
    buildLinkOptions(this.linear.items(), new Set(this.links().map(linkKey)), (key) =>
      this.language.t(key),
    ),
  );
  protected readonly placeholder = computed(() =>
    this.language.t(this.links().length === 0 ? 'links.searchPlaceholder' : 'links.add'),
  );
  protected readonly emptyText = computed(() =>
    this.language.t(
      this.linear.status() === 'READY' ? 'links.noMatches' : 'links.itemsUnavailable',
    ),
  );

  constructor() {
    this.linear.fetch();
  }

  protected add(key: string | null): void {
    if (key === null) return;
    const item = this.panelByKey().get(key);
    if (!item) return;
    this.resolvedByKey.update((resolved) => new Map(resolved).set(key, item));
    this.editor.addLink(this.eventId(), item);
    this.combobox().value.set(null);
  }
}
