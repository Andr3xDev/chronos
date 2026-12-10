import { describe, expect, it } from 'vitest';
import {
  assignLanes,
  blockHeightPx,
  blockIcons,
  columnLayout,
  MIN_BLOCK_HEIGHT_PX,
  placeSegment,
  sizeMode,
  timeTextMode,
  titleLines,
} from './block-layout';
import { Segment } from './segments';

const segment = (
  startMinute: number,
  endMinute: number,
  id = `${startMinute}-${endMinute}`,
): Segment => ({
  event: { id, title: id, type: 'EVENT', start: '', end: '', source: 'CHRONOS', links: [] },
  day: '2026-12-08',
  startMinute,
  endMinute,
  continuesBefore: false,
  continuesAfter: false,
});

const place = (
  segments: Segment[],
  layout: 'CASCADE' | 'LANES',
  hourHeight = 60,
): ReturnType<typeof placeSegment>[] => {
  const lanes = assignLanes(segments);
  return lanes.map((item) => placeSegment(item, lanes, { layout, hourHeight }));
};

describe('block size', () => {
  it('subtracts the gap from the slot', () => {
    expect(blockHeightPx(segment(0, 60), 60)).toBe(58);
    expect(blockHeightPx(segment(0, 15), 60)).toBe(13);
  });

  it('keeps a very short event visible at the lowest zoom', () => {
    expect(blockHeightPx(segment(0, 3), 24)).toBe(MIN_BLOCK_HEIGHT_PX);
  });

  it('switches mode at 16 and 42 px of drawn height', () => {
    expect([15, 16, 41, 42].map(sizeMode)).toEqual(['TINY', 'COMPACT', 'COMPACT', 'STACKED']);
  });

  it('fits 1 to 3 title lines', () => {
    expect([42, 62, 80].map(titleLines)).toEqual([1, 2, 3]);
  });

  it('recomputes the mode when the zoom changes', () => {
    const quarter = segment(0, 15);
    expect(sizeMode(blockHeightPx(quarter, 88))).toBe('COMPACT');
    expect(sizeMode(blockHeightPx(quarter, 44))).toBe('TINY');
  });
});

describe('assignLanes', () => {
  it('puts touching events in the same lane of separate clusters', () => {
    const lanes = assignLanes([segment(60, 120), segment(120, 180)]);
    expect(lanes.map(({ lane, lanes: count }) => [lane, count])).toEqual([
      [0, 1],
      [0, 1],
    ]);
  });

  it('gives overlapping events their own lanes and the cluster the same count', () => {
    const lanes = assignLanes([segment(60, 180), segment(90, 120), segment(150, 200)]);
    expect(lanes.map(({ lane, lanes: count }) => [lane, count])).toEqual([
      [0, 2],
      [1, 2],
      [1, 2],
    ]);
  });

  it('chains a cluster through events that overlap only the previous one', () => {
    const lanes = assignLanes([segment(0, 60), segment(30, 120), segment(90, 150)]);
    expect(lanes.map(({ lane, lanes: count }) => [lane, count])).toEqual([
      [0, 2],
      [1, 2],
      [0, 2],
    ]);
  });
});

describe('placeSegment', () => {
  it('offsets 12% when the block starts 60 px below the previous one', () => {
    expect(place([segment(0, 180), segment(60, 180)], 'CASCADE')[1]).toMatchObject({
      leftPct: 12,
      widthPct: 88,
      zIndex: 2,
      ringed: true,
    });
  });

  it('offsets 45% when it starts 20 px below', () => {
    expect(place([segment(0, 180), segment(20, 180)], 'CASCADE')[1].leftPct).toBe(45);
  });

  it('caps the offset at lane 2', () => {
    const placements = place(
      [segment(0, 300), segment(60, 300), segment(120, 300), segment(180, 300)],
      'CASCADE',
    );
    expect(placements[2].leftPct).toBe(24);
    expect(placements[3].leftPct).toBe(24);
  });

  it('switches from 45% to 12% when 30 px of gap grows to 45 px', () => {
    const pair = [segment(0, 180), segment(30, 180)];
    expect(place(pair, 'CASCADE', 60)[1].leftPct).toBe(45);
    expect(place(pair, 'CASCADE', 90)[1].leftPct).toBe(12);
  });

  it('splits the width in side-by-side lanes', () => {
    const placements = place([segment(0, 60), segment(30, 90)], 'LANES');
    expect(placements.map(({ leftPct, widthPct }) => [leftPct, widthPct])).toEqual([
      [0, 50],
      [50, 50],
    ]);
  });

  it('marks every block of a cascade, lane 0 included, and none of a lone block', () => {
    expect(place([segment(0, 120), segment(30, 120)], 'CASCADE').map((p) => p.inCascade)).toEqual([
      true,
      true,
    ]);
    expect(place([segment(0, 60)], 'CASCADE')[0]).toMatchObject({
      inCascade: false,
      widthPct: 100,
    });
  });
});

describe('columnLayout', () => {
  it('cascades Week days except the widened one', () => {
    expect(columnLayout('WEEK', null, 'a')).toBe('CASCADE');
    expect(columnLayout('WEEK', 'b', 'a')).toBe('CASCADE');
    expect(columnLayout('WEEK', 'a', 'a')).toBe('LANES');
  });

  it('uses lanes in 3 days', () => {
    expect(columnLayout('THREE_DAYS', null, 'a')).toBe('LANES');
  });
});

describe('timeTextMode', () => {
  it('maps size and layout to the text shown', () => {
    expect(timeTextMode('TINY', 'LANES')).toBe('NONE');
    expect(timeTextMode('COMPACT', 'CASCADE')).toBe('START');
    expect(timeTextMode('COMPACT', 'LANES')).toBe('START');
    expect(timeTextMode('STACKED', 'CASCADE')).toBe('START');
    expect(timeTextMode('STACKED', 'LANES')).toBe('RANGE');
  });
});

describe('blockIcons', () => {
  const meeting = { type: 'MEETING', links: [{}, {}] };

  it('shows the link count and the people icon on a stacked block', () => {
    expect(blockIcons('STACKED', false, meeting)).toEqual({
      link: true,
      linkCount: 2,
      people: true,
    });
  });

  it('omits the count for a single link', () => {
    expect(blockIcons('STACKED', false, { type: 'EVENT', links: [{}] })).toEqual({
      link: true,
      linkCount: null,
      people: false,
    });
  });

  it('shows nothing in compact, tiny or cascaded blocks', () => {
    const none = { link: false, linkCount: null, people: false };
    expect(blockIcons('COMPACT', false, meeting)).toEqual(none);
    expect(blockIcons('TINY', false, meeting)).toEqual(none);
    expect(blockIcons('STACKED', true, meeting)).toEqual(none);
  });
});
