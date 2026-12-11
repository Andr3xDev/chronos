import { minutesToPx } from '../grid/grid-geometry';
import { Segment } from './segments';

// Pixel thresholds assume the 16 px root font they were tuned for; overflow is clipped, not wrapped.
export const BLOCK_GAP_PX = 2;
export const MIN_BLOCK_HEIGHT_PX = 4;
export const TINY_BELOW_PX = 16;
export const COMPACT_BELOW_PX = 42;
export const STACKED_PADDING_Y_PX = 8;
export const TIME_LINE_PX = 16;
export const TITLE_LINE_PX = 18;
export const STACKED_GAP_PX = 2;
export const MAX_TITLE_LINES = 3;
export const CASCADE_FAR_START_PX = 40;
export const CASCADE_FAR_OFFSET_PCT = 12;
export const CASCADE_NEAR_OFFSET_PCT = 45;
/** A cascade whose deepest block would be narrower than this falls back to side-by-side lanes. */
export const CASCADE_MIN_WIDTH_PCT = 50;
export const FULL_WIDTH_PCT = 100;

export type SizeMode = 'TINY' | 'COMPACT' | 'STACKED';
export type LayoutMode = 'CASCADE' | 'LANES';

export interface LaneSegment extends Segment {
  readonly lane: number;
  /** How many lanes the overlap cluster of this segment needs. */
  readonly lanes: number;
  /** Index of the overlap cluster within the day. */
  readonly cluster: number;
}

export interface Placement {
  readonly leftPct: number;
  readonly widthPct: number;
  readonly zIndex: number;
  /** Any block that overlaps another gets a separating border, in a cascade and in lanes. */
  readonly ringed: boolean;
  /** Part of a Week cascade, lane 0 included: such blocks drop their icons. */
  readonly inCascade: boolean;
}

export interface BlockIcons {
  readonly link: boolean;
  /** Shown beside the link icon only when there is more than one link. */
  readonly linkCount: number | null;
  readonly people: boolean;
}

/** Only a Week day that is not the widened one cascades; 3 days and a widened day use lanes. */
export const columnLayout = (view: string, widenedDay: string | null, day: string): LayoutMode =>
  view === 'WEEK' && widenedDay !== day ? 'CASCADE' : 'LANES';

/** The drawn height: the slot minus the gap between blocks, never below a visible sliver. */
export const blockHeightPx = (segment: Segment, hourHeight: number): number =>
  Math.max(
    MIN_BLOCK_HEIGHT_PX,
    minutesToPx(segment.endMinute - segment.startMinute, hourHeight) - BLOCK_GAP_PX,
  );

export function sizeMode(heightPx: number): SizeMode {
  if (heightPx < TINY_BELOW_PX) return 'TINY';
  return heightPx < COMPACT_BELOW_PX ? 'COMPACT' : 'STACKED';
}

/** Title lines a stacked block has room for after padding, the time line and the gap. */
export function titleLines(heightPx: number): number {
  const room = heightPx - STACKED_PADDING_Y_PX - TIME_LINE_PX - STACKED_GAP_PX;
  return Math.min(MAX_TITLE_LINES, Math.max(1, Math.floor(room / TITLE_LINE_PX)));
}

const overlaps = (a: Segment, b: Segment): boolean =>
  a.startMinute < b.endMinute && b.startMinute < a.endMinute;

/** Lanes for the segments of one day; touching edges do not overlap. */
export function assignLanes(segments: readonly Segment[]): LaneSegment[] {
  const sorted = [...segments].sort(
    (a, b) => a.startMinute - b.startMinute || b.endMinute - a.endMinute,
  );
  const placed: { segment: Segment; lane: number; cluster: number }[] = [];
  const clusterLanes: number[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -Infinity;

  for (const segment of sorted) {
    if (segment.startMinute >= clusterEnd) {
      laneEnds = [];
      clusterLanes.push(0);
      clusterEnd = segment.endMinute;
    } else {
      clusterEnd = Math.max(clusterEnd, segment.endMinute);
    }
    const free = laneEnds.findIndex((end) => end <= segment.startMinute);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = segment.endMinute;
    const cluster = clusterLanes.length - 1;
    clusterLanes[cluster] = laneEnds.length;
    placed.push({ segment, lane, cluster });
  }
  return placed.map(({ segment, lane, cluster }) => ({
    ...segment,
    lane,
    lanes: clusterLanes[cluster],
    cluster,
  }));
}

/** Each nesting level shifts right from the block it sits on, so offsets accumulate. */
function cascadeOffsets(day: readonly LaneSegment[], hourHeight: number): Map<LaneSegment, number> {
  const offsets = new Map<LaneSegment, number>();
  const offsetOf = (segment: LaneSegment): number => {
    const known = offsets.get(segment);
    if (known !== undefined) return known;
    let leftPct = 0;
    // A lane above 0 normally has a parent; a zero-length segment overlaps nothing, so it may not.
    const parent = day
      .filter((other) => other.lane < segment.lane && overlaps(other, segment))
      .reduce<LaneSegment | undefined>(
        (latest, other) =>
          !latest ||
          other.startMinute > latest.startMinute ||
          (other.startMinute === latest.startMinute && other.lane > latest.lane)
            ? other
            : latest,
        undefined,
      );
    if (parent) {
      const gapPx = minutesToPx(segment.startMinute - parent.startMinute, hourHeight);
      const stepPct =
        gapPx >= CASCADE_FAR_START_PX ? CASCADE_FAR_OFFSET_PCT : CASCADE_NEAR_OFFSET_PCT;
      leftPct = offsetOf(parent) + stepPct;
    }
    offsets.set(segment, leftPct);
    return leftPct;
  };
  day.forEach(offsetOf);
  return offsets;
}

/** Placements for every lane-assigned segment of one day column, in the same order. */
export function placeColumn(
  day: readonly LaneSegment[],
  options: { layout: LayoutMode; hourHeight: number },
): Placement[] {
  const cascading = options.layout === 'CASCADE';
  const offsets = cascading
    ? cascadeOffsets(day, options.hourHeight)
    : new Map<LaneSegment, number>();
  // The decision is per cluster, so its blocks never mix a cascade with lanes.
  const crowdedClusters = new Set(
    day
      .filter((segment) => (offsets.get(segment) ?? 0) > FULL_WIDTH_PCT - CASCADE_MIN_WIDTH_PCT)
      .map((segment) => segment.cluster),
  );
  return day.map((segment) => {
    const overlapping = segment.lanes > 1;
    if (cascading && overlapping && !crowdedClusters.has(segment.cluster)) {
      const leftPct = offsets.get(segment)!;
      return {
        leftPct,
        widthPct: FULL_WIDTH_PCT - leftPct,
        zIndex: segment.lane + 1,
        ringed: true,
        inCascade: true,
      };
    }
    const sideBySide = !cascading || overlapping;
    const widthPct = sideBySide ? FULL_WIDTH_PCT / segment.lanes : FULL_WIDTH_PCT;
    return {
      leftPct: sideBySide ? segment.lane * widthPct : 0,
      widthPct,
      zIndex: 1,
      ringed: overlapping,
      inCascade: false,
    };
  });
}

export function blockIcons(
  size: SizeMode,
  inCascade: boolean,
  event: { type: string; links: readonly unknown[] },
): BlockIcons {
  const visible = size === 'STACKED' && !inCascade;
  return {
    link: visible && event.links.length > 0,
    linkCount: visible && event.links.length > 1 ? event.links.length : null,
    people: visible && event.type === 'MEETING',
  };
}
