import {
  Directive,
  ElementRef,
  Signal,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';

/** Shared behavior of the components that decorate a native `<button>` or `<a>`. */
@Directive({
  host: {
    '[attr.type]': 'nativeType()',
    '[attr.disabled]': '!isLink && blocked() ? "" : null',
  },
})
export abstract class NativeButton {
  /** `<button>` only: a link cannot be disabled in HTML, so an unavailable action is a button. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Ignored on a link. Defaults to "button" so a click never submits a form by accident. */
  readonly type = input<'button' | 'submit' | 'reset'>('button');

  protected readonly isLink =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'A';

  protected readonly nativeType = computed(() => (this.isLink ? null : this.type()));
  /** Whether the native `disabled` attribute is set; a link never gets it. */
  protected readonly blocked: Signal<boolean> = computed(() => this.disabled());
}
