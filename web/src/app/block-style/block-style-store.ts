import { Injectable, computed, inject, signal } from '@angular/core';
import { EventType } from '../calendar/events/event.model';
import { TranslationKey } from '../i18n/en';
import { LanguageService } from '../i18n/language.service';
import {
  SaveSlot,
  markSent,
  nextToSend,
  onFailed,
  onSaved,
  queueChange,
} from '../shared/save-queue';
import { ToastService } from '../ui/toast/toast.service';
import { BlockStyleApi } from './block-style-api';
import { DEFAULT_BLOCK_SETTINGS } from './block-style-defaults';
import { BlockColor, BlockSettings, LabelColor } from './block-style.model';
import { withLabelColor, withLinkedColor, withTypeColor, withTypeName } from './color-rules';

export type BlockStyleStatus = 'LOADING' | 'READY' | 'ERROR';

type SaveKind = 'TYPE_NAME' | 'TYPE_COLOR' | 'LINKED_COLOR' | 'LABEL_COLOR';

const TOAST_KEYS: Record<SaveKind, TranslationKey> = {
  TYPE_NAME: 'customize.toast.typeName',
  TYPE_COLOR: 'customize.toast.typeColor',
  LINKED_COLOR: 'customize.toast.linkedColor',
  LABEL_COLOR: 'customize.toast.labelColor',
};

const TYPES: readonly EventType[] = ['EVENT', 'MEETING'];

const sameSettings = (a: BlockSettings, b: BlockSettings): boolean => {
  const labelIds = Object.keys(a.labelColors);
  return (
    a.linkedColor === b.linkedColor &&
    TYPES.every(
      (type) =>
        a.eventTypes[type].color === b.eventTypes[type].color &&
        a.eventTypes[type].customName === b.eventTypes[type].customName,
    ) &&
    labelIds.length === Object.keys(b.labelColors).length &&
    labelIds.every((id) => a.labelColors[id] === b.labelColors[id])
  );
};

/**
 * The single source of block colors and type names for the grid, the panel and Customize. It loads
 * once when first injected; edits show at once and save through the shared queue, one request at a time.
 */
@Injectable({ providedIn: 'root' })
export class BlockStyleStore {
  private readonly api = inject(BlockStyleApi);
  private readonly toast = inject(ToastService);
  private readonly language = inject(LanguageService);

  private readonly confirmed = signal<BlockSettings>(DEFAULT_BLOCK_SETTINGS);
  private readonly slot = signal<SaveSlot<BlockSettings> | undefined>(undefined);
  private readonly statusState = signal<BlockStyleStatus>('LOADING');
  private lastKind: SaveKind = 'TYPE_COLOR';
  private sentKind: SaveKind = 'TYPE_COLOR';

  /** The displayed document: the unsaved edit if any, else the last loaded one (defaults until then). */
  readonly settings = computed(() => this.slot()?.desired ?? this.confirmed());
  readonly status = this.statusState.asReadonly();
  readonly settled = computed(() => this.statusState() !== 'LOADING');
  /** Editing is off while loading or after a failed load, so the defaults never overwrite a stored document. */
  readonly editable = computed(() => this.statusState() === 'READY');
  readonly linkedColor = computed(() => this.settings().linkedColor);

  constructor() {
    this.load();
  }

  typeName(type: EventType): string {
    return this.settings().eventTypes[type].customName ?? this.language.t(`calendar.type.${type}`);
  }

  typeColor(type: EventType): BlockColor {
    return this.settings().eventTypes[type].color;
  }

  /** The default name typed back in means "no custom name", so it follows the language again. */
  setTypeName(type: EventType, text: string): void {
    const name = text.trim() === this.language.t(`calendar.type.${type}`) ? '' : text;
    this.edit('TYPE_NAME', (settings) => withTypeName(settings, type, name));
  }

  setTypeColor(type: EventType, color: BlockColor): void {
    this.edit('TYPE_COLOR', (settings) => withTypeColor(settings, type, color));
  }

  setLinkedColor(color: BlockColor): void {
    this.edit('LINKED_COLOR', (settings) => withLinkedColor(settings, color));
  }

  setLabelColor(labelId: string, color: LabelColor): void {
    this.edit('LABEL_COLOR', (settings) => withLabelColor(settings, labelId, color));
  }

  reload(): void {
    if (this.statusState() !== 'ERROR') return;
    this.statusState.set('LOADING');
    this.load();
  }

  private load(): void {
    this.api.get().subscribe({
      next: (settings) => {
        this.confirmed.set(settings);
        this.statusState.set('READY');
      },
      error: () => this.statusState.set('ERROR'),
    });
  }

  private edit(kind: SaveKind, change: (settings: BlockSettings) => BlockSettings): void {
    if (!this.editable()) return;
    const displayed = this.settings();
    const next = change(displayed);
    if (next === displayed || sameSettings(next, displayed)) return;

    this.slot.update((slot) => queueChange(slot, this.confirmed(), next));
    this.lastKind = kind;
    this.pump();
  }

  private pump(): void {
    const slot = this.slot();
    if (!slot) return;
    const body = nextToSend(slot, sameSettings);
    if (body === null) {
      if (slot.inFlight === null) this.slot.set(undefined);
      return;
    }
    this.slot.set(markSent(slot, body));
    this.sentKind = this.lastKind;
    this.api.save(body).subscribe({
      next: (saved) => this.saved(saved),
      error: () => this.failed(),
    });
  }

  private saved(saved: BlockSettings): void {
    this.slot.update((slot) => slot && onSaved(slot, saved));
    this.confirmed.set(saved);
    this.toast.show({ title: this.language.t(TOAST_KEYS[this.sentKind]), tone: 'success' });
    this.pump();
  }

  private failed(): void {
    this.slot.update((slot) => slot && onFailed(slot));
    this.toast.show({ title: this.language.t('customize.toast.saveFailed'), tone: 'danger' });
    this.pump();
  }
}
