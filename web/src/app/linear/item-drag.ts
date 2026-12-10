import { LinearItemLink } from './linear-item.model';
import { linkKey } from './link-key';

export const LINEAR_ITEM_DRAG_TYPE = 'application/x-chronos-linear-item';

/** Marks the drag as a Linear item: the payload is its `linkKey`. */
export function writeItemDrag(dataTransfer: DataTransfer, link: LinearItemLink): void {
  dataTransfer.setData(LINEAR_ITEM_DRAG_TYPE, linkKey(link));
  dataTransfer.effectAllowed = 'copy';
}

/** True while a Linear item is dragged; the payload itself is readable only on drop. */
export const hasItemDrag = (dataTransfer: DataTransfer): boolean =>
  dataTransfer.types.includes(LINEAR_ITEM_DRAG_TYPE);

/** The dragged item's `linkKey`, or `null` for a foreign drag. */
export const readItemDrag = (dataTransfer: DataTransfer): string | null =>
  dataTransfer.getData(LINEAR_ITEM_DRAG_TYPE) || null;
