import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface IconShape {
  readonly paths: readonly string[];
  readonly strokeWidth?: number;
  readonly filled?: boolean;
}

const DEFAULT_STROKE_WIDTH = 1.75;
const DOT_RADIUS = 1.6;
const dot = (centerX: number) =>
  `M${centerX - DOT_RADIUS} 12a${DOT_RADIUS} ${DOT_RADIUS} 0 1 0 ${2 * DOT_RADIUS} 0a${DOT_RADIUS} ${DOT_RADIUS} 0 1 0 ${-2 * DOT_RADIUS} 0z`;

const STATUS_RING = 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16z';

/** The monoline icons of nuytek's web set (bundle.js) that Chronos uses. */
const ICON_SHAPES = {
  'alert-circle': { paths: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z', 'M12 7v6', 'M12 16.5h.01'] },
  calendar: { paths: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v4M16 3v4'] },
  check: { paths: ['M5 12l5 5 9-10'], strokeWidth: 2 },
  'chevron-down': { paths: ['M6 9l6 6 6-6'] },
  'chevron-left': { paths: ['M15 6l-6 6 6 6'] },
  'chevron-right': { paths: ['M9 6l6 6-6 6'] },
  clock: { paths: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z', 'M12 7v5l3 2'] },
  close: { paths: ['M6 6l12 12M18 6L6 18'], strokeWidth: 2 },
  error: { paths: ['M12 8v5', 'M12 16h.01', 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z'] },
  'external-link': {
    paths: ['M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
  },
  filter: { paths: ['M4 6h16M7 12h10M10 18h4'] },
  info: { paths: ['M12 11v5', 'M12 8h.01', 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z'] },
  initiative: { paths: ['M5 21V4', 'M5 4h11l-2 4 2 4H5'] },
  issue: {
    paths: [
      'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z',
      'M8 9h8M8 13h5',
    ],
  },
  keyboard: {
    paths: [
      'M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z',
      'M7 10h.01M11 10h.01M15 10h.01M18 10h.01',
      'M8 14h8',
    ],
  },
  link: {
    paths: [
      'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1',
      'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    ],
  },
  minus: { paths: ['M5 12h14'] },
  more: { paths: [dot(5), dot(12), dot(19)], filled: true },
  panel: {
    paths: ['M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M15 4v16'],
  },
  people: {
    paths: [
      'M6 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0z',
      'M3 19a6 6 0 0 1 12 0',
      'M16 5.5a3 3 0 0 1 0 5',
      'M18 19a6 6 0 0 0-2.5-4.9',
    ],
  },
  plug: {
    paths: [
      'M10 14a4 4 0 0 0 5.7 0l1.3-1.3M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7',
      'M16 3v3M21 8h-3',
    ],
  },
  plus: { paths: ['M12 5v14M5 12h14'] },
  project: { paths: ['M12 3l8 4.5v9L12 21l-8-4.5v-9z', 'M12 12l8-4.5M12 12v9M12 12L4 7.5'] },
  refresh: { paths: ['M20 12a8 8 0 1 1-2.34-5.66', 'M20 4v4h-4'] },
  restore: { paths: ['M4 12h6M4 12l3-3M4 12l3 3M20 12h-6M20 12l-3-3M20 12l-3 3'] },
  schedule: {
    paths: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v4M16 3v4', 'M12 12.5v5M9.5 15h5'],
  },
  'status-backlog': {
    paths: [
      'M20 12A8 8 0 0 1 19.39 15.06',
      'M17.66 17.66A8 8 0 0 1 15.06 19.39',
      'M12 20A8 8 0 0 1 8.94 19.39',
      'M6.34 17.66A8 8 0 0 1 4.61 15.06',
      'M4 12A8 8 0 0 1 4.61 8.94',
      'M6.34 6.34A8 8 0 0 1 8.94 4.61',
      'M12 4A8 8 0 0 1 15.06 4.61',
      'M17.66 6.34A8 8 0 0 1 19.39 8.94',
    ],
    strokeWidth: 2,
  },
  'status-canceled': { paths: [STATUS_RING, 'M9.5 9.5l5 5M14.5 9.5l-5 5'], strokeWidth: 2 },
  'status-done': { paths: [STATUS_RING, 'M8.5 12l2.5 2.5 4.5-5'], strokeWidth: 2 },
  'status-progress': { paths: [STATUS_RING, 'M12 8a4 4 0 0 1 0 8z'], strokeWidth: 2 },
  'status-review': { paths: [STATUS_RING, 'M12 12V8a4 4 0 1 1-4 4z'], strokeWidth: 2 },
  'status-todo': { paths: [STATUS_RING], strokeWidth: 2 },
  unlink: {
    paths: [
      'M9.5 14.5l-1 1a4 4 0 0 1-5.7-5.7l3-3a4 4 0 0 1 5.7 0',
      'M14.5 9.5l1-1a4 4 0 0 1 5.7 5.7l-3 3a4 4 0 0 1-5.7 0',
      'M8 3v2M3 8h2M16 21v-2M21 16h-2',
    ],
  },
  warning: { paths: ['M12 4l9 16H3z', 'M12 10v4', 'M12 17h.01'] },
  widen: { paths: ['M10 12H3M3 12l3-3M3 12l3 3M14 12h7M21 12l-3-3M21 12l-3 3'] },
} as const satisfies Record<string, IconShape>;

export type IconName = keyof typeof ICON_SHAPES;
export const ICON_NAMES = Object.keys(ICON_SHAPES) as IconName[];

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './icon.css',
  template: `
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      stroke-linecap="round"
      stroke-linejoin="round"
      [class.app-icon--sm]="size() === 'sm'"
      [class.app-icon--lg]="size() === 'lg'"
      [attr.fill]="shape().filled ? 'currentColor' : 'none'"
      [attr.stroke]="shape().filled ? null : 'currentColor'"
      [attr.stroke-width]="shape().strokeWidth ?? defaultStrokeWidth"
    >
      @for (path of shape().paths; track path) {
        <path [attr.d]="path" />
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  /** Only for places where nuytek sets no size of its own; inside a Button, Card or Notice the component decides. */
  readonly size = input<'sm' | 'lg'>();

  protected readonly defaultStrokeWidth = DEFAULT_STROKE_WIDTH;
  protected readonly shape = computed<IconShape>(() => ICON_SHAPES[this.name()]);
}
