import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
} from '@angular/core';
import { Tone } from '../tone';

const DEFAULT_MAX_COUNT = 99;

@Component({
  selector: 'app-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nt-badge',
    '[class]': 'toneClass()',
    '[class.nt-badge--dot]': 'dot()',
    '[class.nt-badge--float]': 'floating()',
  },
  template: `
    @if (!dot()) {
      <span aria-hidden="true">{{ text() }}</span>
    }
    <span class="nt-sr">{{ label() }}</span>
  `,
})
export class Badge {
  /** Accessible text that says what is counted, for example "3 unconfirmed". */
  readonly label = input.required<string>();
  readonly count = input(0, { transform: numberAttribute });
  /** Above this the badge shows "max+". */
  readonly max = input(DEFAULT_MAX_COUNT, { transform: numberAttribute });
  /** Just a dot: something is pending, and how many does not matter. */
  readonly dot = input(false, { transform: booleanAttribute });
  /** Sits on the corner of a `position: relative` parent. */
  readonly floating = input(false, { transform: booleanAttribute });
  readonly tone = input<Exclude<Tone, 'success' | 'warning'>>('accent');

  protected readonly toneClass = computed(() => `nt-badge--${this.tone()}`);
  protected readonly text = computed(() =>
    this.count() > this.max() ? `${this.max()}+` : String(this.count()),
  );
}
