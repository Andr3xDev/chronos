import { Directive, ElementRef, OnDestroy, inject, input } from '@angular/core';
import { LinearItems } from '../../linear/linear-items';
import { hasItemDrag, readItemDrag } from '../../linear/item-drag';
import { linkKey } from '../../linear/link-key';
import { CalendarState } from '../calendar-state';
import { EventEditor } from '../editing/event-editor';
import { dayStartMs } from '../time/zone-time';
import { dropStartMs } from './drop-start';
import { ItemScheduler } from './item-scheduler';

/** Read by `event-block.css`; set by hand because the block does not know a drag is over it. */
const DROP_TARGET_ATTRIBUTE = 'data-drop-target';

/**
 * Books a panel item dropped on the day columns, or links it to the saved event block it lands on.
 * Put it on the element `appGridPointer` is on; `appItemDrop` takes the width fraction of each
 * column. A drop outside the columns does nothing.
 */
@Directive({
  selector: '[appItemDrop]',
  host: {
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave($event)',
    '(drop)': 'onDrop($event)',
    // A drag cancelled elsewhere, or dropped outside the columns, never reaches the handlers above.
    '(document:dragstart)': 'onDragStart($event)',
    '(document:dragend)': 'endDrag()',
    '(document:drop)': 'endDrag()',
  },
})
export class ItemDrop implements OnDestroy {
  readonly fractions = input.required<readonly number[]>({ alias: 'appItemDrop' });

  private readonly columns = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly state = inject(CalendarState);
  private readonly items = inject(LinearItems);
  private readonly editor = inject(EventEditor);
  private readonly scheduler = inject(ItemScheduler);
  private dropTarget: HTMLElement | null = null;
  /** The payload is unreadable during dragover, so it is kept from dragstart. */
  private draggedKey: string | null = null;

  ngOnDestroy(): void {
    this.endDrag();
  }

  protected onDragStart(event: DragEvent): void {
    this.draggedKey =
      event.dataTransfer && hasItemDrag(event.dataTransfer)
        ? readItemDrag(event.dataTransfer)
        : null;
  }

  protected endDrag(): void {
    this.draggedKey = null;
    this.markDropTarget(null);
  }

  protected onDragOver(event: DragEvent): void {
    if (!event.dataTransfer || !hasItemDrag(event.dataTransfer)) return;
    event.preventDefault();
    const block = this.savedBlockAt(event);
    const alreadyLinked = block !== null && this.isLinked(block);
    event.dataTransfer.dropEffect = alreadyLinked ? 'none' : 'copy';
    this.markDropTarget(alreadyLinked ? null : block);
  }

  protected onDragLeave(event: DragEvent): void {
    // Firefox reports 0,0 on some dragleave events; that is no position, so keep the target.
    if (event.clientX === 0 && event.clientY === 0) return;
    // relatedTarget is null in some browsers on every child-to-child move, so the pointer decides.
    const rect = this.columns.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX < rect.right &&
      event.clientY >= rect.top &&
      event.clientY < rect.bottom;
    if (!inside) this.markDropTarget(null);
  }

  protected onDrop(event: DragEvent): void {
    if (!event.dataTransfer || !hasItemDrag(event.dataTransfer)) return;
    event.preventDefault();
    const block = this.savedBlockAt(event);
    this.markDropTarget(null);
    const key = readItemDrag(event.dataTransfer);
    const item = this.items.items().find((candidate) => linkKey(candidate.link) === key);
    if (!item) return;
    if (block) {
      this.scheduler.linkToEvent(item, block.dataset['eventId']!);
      return;
    }
    const rect = this.columns.getBoundingClientRect();
    const startMs = dropStartMs(
      { x: event.clientX - rect.left, y: event.clientY - rect.top },
      {
        fractions: this.fractions(),
        columnsWidth: rect.width,
        hourHeight: this.state.hourHeight(),
        dayStartsMs: this.state.days().map(dayStartMs),
      },
    );
    if (startMs !== null) this.scheduler.scheduleAt(item, startMs);
  }

  /** A draft or preview block counts as empty space: it has no saved event to link. */
  private savedBlockAt(event: DragEvent): HTMLElement | null {
    const target = event.target instanceof Element ? event.target : null;
    return target?.closest<HTMLElement>('app-event-block[data-event-id]:not([data-draft])') ?? null;
  }

  private isLinked(block: HTMLElement): boolean {
    const event = this.editor.displayedEvents().find((e) => e.id === block.dataset['eventId']);
    return !!event && event.links.some((link) => linkKey(link) === this.draggedKey);
  }

  private markDropTarget(block: HTMLElement | null): void {
    if (block === this.dropTarget) return;
    this.dropTarget?.removeAttribute(DROP_TARGET_ATTRIBUTE);
    block?.setAttribute(DROP_TARGET_ATTRIBUTE, '');
    this.dropTarget = block;
  }
}
