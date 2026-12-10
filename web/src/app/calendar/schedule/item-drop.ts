import { Directive, ElementRef, inject, input } from '@angular/core';
import { LinearItems } from '../../linear/linear-items';
import { hasItemDrag, readItemDrag } from '../../linear/item-drag';
import { linkKey } from '../../linear/link-key';
import { CalendarState } from '../calendar-state';
import { dayStartMs } from '../time/zone-time';
import { dropStartMs } from './drop-start';
import { ItemScheduler } from './item-scheduler';

/**
 * Books a panel item dropped on the day columns. Put it on the element `appGridPointer` is on;
 * `appItemDrop` takes the width fraction of each column. A drop outside the columns does nothing.
 */
@Directive({
  selector: '[appItemDrop]',
  host: { '(dragover)': 'onDragOver($event)', '(drop)': 'onDrop($event)' },
})
export class ItemDrop {
  readonly fractions = input.required<readonly number[]>({ alias: 'appItemDrop' });

  private readonly columns = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly state = inject(CalendarState);
  private readonly items = inject(LinearItems);
  private readonly scheduler = inject(ItemScheduler);

  protected onDragOver(event: DragEvent): void {
    if (!event.dataTransfer || !hasItemDrag(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }

  protected onDrop(event: DragEvent): void {
    if (!event.dataTransfer || !hasItemDrag(event.dataTransfer)) return;
    event.preventDefault();
    const key = readItemDrag(event.dataTransfer);
    const item = this.items.items().find((candidate) => linkKey(candidate.link) === key);
    if (!item) return;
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
}
