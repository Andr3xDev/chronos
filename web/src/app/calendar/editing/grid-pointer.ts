import { DestroyRef, DOCUMENT, Directive, ElementRef, inject, input } from '@angular/core';
import { CalendarState } from '../calendar-state';
import { CalendarEvents } from '../events/calendar-events';
import { dayStartMs } from '../time/zone-time';
import { DragContext, DragKind, DragState, Point, move, press, release } from './drag-session';
import { EventEditor } from './event-editor';

const EVENT_SELECTOR = '[data-event-id]';
const RESIZE_HANDLE_SELECTOR = '[data-resize-handle]';
const PRIMARY_BUTTON = 0;

/**
 * Turns pointer gestures on the day columns into create, move and resize drags. Put it on the
 * element that holds the day columns; `appGridPointer` is the width fraction of each column, as
 * the grid lays them out. The drag rules live in `drag-session.ts`: this only reads the pointer
 * and the layout and hands the preview and the result to the editor.
 */
@Directive({
  selector: '[appGridPointer]',
  host: { '(pointerdown)': 'onPointerDown($event)' },
})
export class GridPointer {
  readonly fractions = input.required<readonly number[]>({ alias: 'appGridPointer' });

  private readonly columns = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly window = inject(DOCUMENT).defaultView!;
  private readonly state = inject(CalendarState);
  private readonly calendarEvents = inject(CalendarEvents);
  private readonly editor = inject(EventEditor);

  private session: { id: string; kind: DragKind; state: DragState; dragged: boolean } | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.endSession());
  }

  protected onPointerDown(event: PointerEvent): void {
    if (
      this.session ||
      !event.isPrimary ||
      event.button !== PRIMARY_BUTTON ||
      event.pointerType === 'touch'
    ) {
      return;
    }
    const target = event.target as Element;
    const block = target.closest<HTMLElement>(EVENT_SELECTOR);
    if (block && 'draft' in block.dataset) return;

    const saved = block
      ? this.calendarEvents.events().find((candidate) => candidate.id === block.dataset['eventId'])
      : undefined;
    if (block && !saved) return;
    const kind: DragKind = !block
      ? 'CREATE'
      : target.closest(RESIZE_HANDLE_SELECTOR)
        ? 'RESIZE'
        : 'MOVE';
    const original = saved
      ? { startMs: Date.parse(saved.start), endMs: Date.parse(saved.end) }
      : null;

    const dragState = press(kind, this.pointOf(event), original, this.context());
    if (dragState.phase === 'IDLE') return;

    this.session = {
      id: saved?.id ?? crypto.randomUUID(),
      kind,
      state: dragState,
      dragged: false,
    };
    this.window.addEventListener('pointermove', this.onPointerMove);
    this.window.addEventListener('pointerup', this.onPointerUp);
    this.window.addEventListener('pointercancel', this.onPointerCancel);
    this.window.addEventListener('keydown', this.onKeyDown, true);
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    const session = this.session;
    if (!session) return;
    session.state = move(session.state, this.pointOf(event), this.context());
    if (session.state.phase !== 'DRAGGING') return;
    session.dragged = true;
    this.editor.dragPreview.set({ id: session.id, ...session.state.preview });
  };

  private readonly onPointerUp = (): void => {
    const session = this.session;
    if (!session) return;
    const result = release(session.state);
    this.endSession();
    if (session.dragged) this.swallowNextClick();
    if (result.type !== 'COMMIT') {
      this.editor.dragPreview.set(null);
      return;
    }
    if (session.kind === 'CREATE') {
      // The click that follows this release would count as an outside click and close the new popover.
      setTimeout(() => {
        this.editor.dragPreview.set(null);
        this.editor.createDraft(result.startMs, result.endMs, 'DRAG');
      });
      return;
    }
    this.editor.change(session.id, {
      start: new Date(result.startMs).toISOString(),
      end: new Date(result.endMs).toISOString(),
    });
    this.editor.dragPreview.set(null);
  };

  private readonly onPointerCancel = (): void => {
    const dragged = this.session?.dragged;
    this.endSession();
    this.editor.dragPreview.set(null);
    if (dragged) this.swallowNextClick();
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const session = this.session;
    if (event.key !== 'Escape' || !session) return;
    event.stopPropagation();
    event.preventDefault();
    this.endSession();
    this.editor.dragPreview.set(null);
    if (session.dragged) this.swallowClickAfterRelease();
  };

  private endSession(): void {
    this.session = null;
    this.window.removeEventListener('pointermove', this.onPointerMove);
    this.window.removeEventListener('pointerup', this.onPointerUp);
    this.window.removeEventListener('pointercancel', this.onPointerCancel);
    this.window.removeEventListener('keydown', this.onKeyDown, true);
  }

  /** The click that ends a real drag must not also open the block under the pointer. */
  private swallowNextClick(): void {
    const swallow = (click: Event): void => {
      click.stopPropagation();
      click.preventDefault();
    };
    this.window.addEventListener('click', swallow, true);
    setTimeout(() => this.window.removeEventListener('click', swallow, true));
  }

  /** After Esc the button is still down, so the click that ends the gesture comes after the session. */
  private swallowClickAfterRelease(): void {
    const onRelease = (): void => {
      this.window.removeEventListener('pointerup', onRelease);
      this.window.removeEventListener('pointercancel', onRelease);
      this.swallowNextClick();
    };
    this.window.addEventListener('pointerup', onRelease);
    this.window.addEventListener('pointercancel', onRelease);
  }

  private pointOf(event: PointerEvent): Point {
    const rect = this.columns.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private context(): DragContext {
    const { from, to } = this.state.range();
    return {
      hourHeight: this.state.hourHeight(),
      fractions: this.fractions(),
      columnsWidth: this.columns.getBoundingClientRect().width,
      dayStartsMs: this.state.days().map(dayStartMs),
      rangeFromMs: Date.parse(from),
      rangeToMs: Date.parse(to),
    };
  }
}
