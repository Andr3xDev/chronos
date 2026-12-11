import { dayStartMs } from '../time/zone-time';
import { DragContext, DragState, move, press, release } from './drag-session';

const MIN_MS = 60_000;
const DAYS = ['2026-12-09', '2026-12-10', '2026-12-11'];
/** 1 px per minute, three 100 px columns. */
const ctx: DragContext = {
  hourHeight: 60,
  fractions: [1, 1, 1],
  columnsWidth: 300,
  dayStartsMs: DAYS.map(dayStartMs),
  rangeFromMs: dayStartMs(DAYS[0]),
  rangeToMs: dayStartMs(DAYS[2]) + 1440 * MIN_MS,
};
const at = (dayIndex: number, minute: number): number =>
  ctx.dayStartsMs[dayIndex] + minute * MIN_MS;
const times = (startMs: number, endMs: number) => ({ startMs, endMs });

function preview(state: DragState) {
  if (state.phase !== 'DRAGGING') throw new Error(`not dragging: ${state.phase}`);
  return state.preview;
}

describe('drag threshold', () => {
  const pressed = press('CREATE', { x: 50, y: 600 }, null, ctx);

  it('stays pressed at 6 px and drags at 7 px', () => {
    expect(move(pressed, { x: 56, y: 600 }, ctx).phase).toBe('PRESSED');
    expect(move(pressed, { x: 50, y: 607 }, ctx).phase).toBe('DRAGGING');
  });

  it('counts both axes together', () => {
    expect(move(pressed, { x: 53, y: 604 }, ctx).phase).toBe('DRAGGING');
  });

  it('latches once exceeded, even when the pointer returns', () => {
    const dragging = move(pressed, { x: 50, y: 660 }, ctx);

    expect(move(dragging, { x: 50, y: 600 }, ctx).phase).toBe('DRAGGING');
  });

  it('releases as a click without a drag and as nothing when idle', () => {
    expect(release(pressed)).toEqual({ type: 'CLICK' });
    expect(release({ phase: 'IDLE' })).toEqual({ type: 'NONE' });
  });
});

describe('create', () => {
  it('gives 15 minutes from a 7 px drag', () => {
    const state = move(press('CREATE', { x: 150, y: 607 }, null, ctx), { x: 157, y: 607 }, ctx);

    expect(preview(state)).toEqual(times(at(1, 600), at(1, 615)));
  });

  it('snaps the delta and keeps the floored start', () => {
    const state = move(press('CREATE', { x: 50, y: 600 }, null, ctx), { x: 50, y: 650 }, ctx);

    expect(preview(state)).toEqual(times(at(0, 600), at(0, 645)));
  });

  it('keeps 15 minutes when dragging upward', () => {
    const state = move(press('CREATE', { x: 50, y: 600 }, null, ctx), { x: 50, y: 500 }, ctx);

    expect(preview(state)).toEqual(times(at(0, 600), at(0, 615)));
  });

  it('caps at 24 hours', () => {
    const state = move(press('CREATE', { x: 50, y: 60 }, null, ctx), { x: 50, y: 5000 }, ctx);

    expect(preview(state)).toEqual(times(at(0, 60), at(1, 60)));
  });

  it('stops at the end of the range and can cross midnight inside it', () => {
    const crossing = move(press('CREATE', { x: 50, y: 1380 }, null, ctx), { x: 50, y: 1480 }, ctx);
    const last = move(press('CREATE', { x: 250, y: 1380 }, null, ctx), { x: 250, y: 1480 }, ctx);

    expect(preview(crossing)).toEqual(times(at(0, 1380), at(0, 1380) + 105 * MIN_MS));
    expect(preview(last).endMs).toBe(ctx.rangeToMs);
  });

  it('commits only after a drag', () => {
    const dragging = move(press('CREATE', { x: 50, y: 600 }, null, ctx), { x: 50, y: 660 }, ctx);

    expect(release(dragging)).toEqual({ type: 'COMMIT', ...times(at(0, 600), at(0, 660)) });
  });

  it('ignores a create or move press outside the columns', () => {
    const event = times(at(0, 600), at(0, 660));

    expect(press('CREATE', { x: -5, y: 600 }, null, ctx).phase).toBe('IDLE');
    expect(press('CREATE', { x: 300, y: 600 }, null, ctx).phase).toBe('IDLE');
    expect(press('MOVE', { x: 400, y: 500 }, event, ctx).phase).toBe('IDLE');
  });
});

describe('move', () => {
  const original = times(at(0, 10 * 60 + 7), at(0, 11 * 60 + 7));
  const pressMove = (from: number, to: { x: number; y: number }, event = original) =>
    move(press('MOVE', { x: from, y: 500 }, event, ctx), to, ctx);

  it('snaps the delta so odd minutes survive', () => {
    expect(preview(pressMove(50, { x: 50, y: 515 }))).toEqual(
      times(at(0, 10 * 60 + 22), at(0, 11 * 60 + 22)),
    );
  });

  it('shifts by whole days from the pressed column to the pointer column', () => {
    expect(preview(pressMove(50, { x: 250, y: 500 }))).toEqual(
      times(original.startMs + 2 * 1440 * MIN_MS, original.endMs + 2 * 1440 * MIN_MS),
    );
  });

  it('measures the day with a widened column', () => {
    const wide: DragContext = { ...ctx, fractions: [4, 1, 1] };
    const state = move(press('MOVE', { x: 100, y: 500 }, original, wide), { x: 280, y: 500 }, wide);

    expect(preview(state).startMs).toBe(original.startMs + 2 * 1440 * MIN_MS);
  });

  it('may cross midnight', () => {
    const late = times(at(0, 22 * 60), at(0, 23 * 60));

    expect(preview(pressMove(50, { x: 50, y: 590 }, late))).toEqual(
      times(at(0, 23 * 60 + 30), at(1, 30)),
    );
  });

  it('stays inside the visible days', () => {
    expect(preview(pressMove(50, { x: 50, y: -5000 })).startMs).toBe(ctx.rangeFromMs);
    expect(preview(pressMove(250, { x: 250, y: 9000 })).endMs).toBe(ctx.rangeToMs);
  });

  it('moves an event that straddles the range start without a jump or pushing it further out', () => {
    const straddling = times(ctx.rangeFromMs - 60 * MIN_MS, ctx.rangeFromMs + 60 * MIN_MS);

    expect(preview(pressMove(50, { x: 50, y: 515 }, straddling))).toEqual(
      times(straddling.startMs + 15 * MIN_MS, straddling.endMs + 15 * MIN_MS),
    );
    expect(preview(pressMove(50, { x: 50, y: 400 }, straddling)).startMs).toBe(straddling.startMs);
  });

  it('moves an event that straddles the range end by one step', () => {
    const straddling = times(ctx.rangeToMs - 60 * MIN_MS, ctx.rangeToMs + 60 * MIN_MS);

    expect(preview(pressMove(250, { x: 250, y: 485 }, straddling)).startMs).toBe(
      straddling.startMs - 15 * MIN_MS,
    );
    expect(preview(pressMove(250, { x: 250, y: 600 }, straddling)).startMs).toBe(
      straddling.startMs,
    );
  });

  it('keeps the last valid day when the pointer leaves the columns', () => {
    const inside = pressMove(50, { x: 150, y: 500 });
    const outside = move(inside, { x: 400, y: 500 }, ctx);

    expect(preview(outside).startMs).toBe(original.startMs + 1440 * MIN_MS);
  });

  it('commits a changed position and drops a drag back to the start', () => {
    const away = pressMove(50, { x: 50, y: 560 });

    expect(release(away).type).toBe('COMMIT');
    expect(release(move(away, { x: 50, y: 500 }, ctx))).toEqual({ type: 'NONE' });
  });
});

describe('resize', () => {
  const original = times(at(0, 600), at(0, 660));
  const resize = (dy: number, event = original) =>
    preview(move(press('RESIZE', { x: 50, y: 660 }, event, ctx), { x: 50, y: 660 + dy }, ctx));

  it('moves only End, snapped', () => {
    expect(resize(40)).toEqual(times(at(0, 600), at(0, 705)));
  });

  it('keeps at least 15 minutes', () => {
    expect(resize(-500)).toEqual(times(at(0, 600), at(0, 615)));
  });

  it('keeps at most 24 hours', () => {
    expect(resize(5000)).toEqual(times(at(0, 600), at(1, 600)));
  });

  describe('past the range end', () => {
    // Ends 60 minutes after the range, so a rangeTo clamp would pull it back.
    const past = times(ctx.rangeToMs - 120 * MIN_MS, ctx.rangeToMs + 60 * MIN_MS);
    const resizePast = (dx: number, dy: number) =>
      preview(
        move(press('RESIZE', { x: 50, y: 660 }, past, ctx), { x: 50 + dx, y: 660 + dy }, ctx),
      );

    it('does not change on a zero delta', () => {
      expect(resizePast(10, 0)).toEqual(past);
    });

    it('does not grow further on a positive delta', () => {
      expect(resizePast(0, 30)).toEqual(past);
    });

    it('still shrinks on a negative delta', () => {
      expect(resizePast(0, -30)).toEqual(times(past.startMs, past.endMs - 30 * MIN_MS));
    });
  });

  it('keeps 15 minutes when the range edge falls inside them', () => {
    const nearEdge = times(ctx.rangeToMs - 5 * MIN_MS, ctx.rangeToMs - 4 * MIN_MS);

    expect(resize(30, nearEdge).endMs).toBe(nearEdge.startMs + 15 * MIN_MS);
  });

  it('works when the pointer leaves the columns', () => {
    const state = move(press('RESIZE', { x: 50, y: 660 }, original, ctx), { x: 500, y: 690 }, ctx);

    expect(preview(state).endMs).toBe(at(0, 690));
  });
});
