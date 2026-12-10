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

/** The monoline icons of nuytek's web set (bundle.js) that Chronos uses. */
const ICON_SHAPES = {
  calendar: { paths: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v4M16 3v4'] },
  check: { paths: ['M5 12l5 5 9-10'], strokeWidth: 2 },
  'chevron-down': { paths: ['M6 9l6 6 6-6'] },
  'chevron-left': { paths: ['M15 6l-6 6 6 6'] },
  'chevron-right': { paths: ['M9 6l6 6-6 6'] },
  clock: { paths: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z', 'M12 7v5l3 2'] },
  close: { paths: ['M6 6l12 12M18 6L6 18'], strokeWidth: 2 },
  error: { paths: ['M12 8v5', 'M12 16h.01', 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z'] },
  info: { paths: ['M12 11v5', 'M12 8h.01', 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z'] },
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
  plus: { paths: ['M12 5v14M5 12h14'] },
  restore: { paths: ['M4 12h6M4 12l3-3M4 12l3 3M20 12h-6M20 12l-3-3M20 12l-3 3'] },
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
