import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Tooltip } from './tooltip';

@Component({
  imports: [Tooltip],
  template: `<button
    [attr.aria-label]="ariaLabel()"
    [appTooltip]="text()"
    [appTooltipEnabled]="enabled()"
    [appTooltipKeyShortcuts]="keys()"
  >
    {{ content }}
  </button>`,
})
class Host {
  readonly ariaLabel = signal<string | null>(null);
  readonly text = signal('Next');
  readonly enabled = signal(true);
  readonly keys = signal<string | undefined>(undefined);
  content = '';
}

function setup(configure: (host: Host) => void) {
  const fixture = TestBed.createComponent(Host);
  configure(fixture.componentInstance);
  fixture.detectChanges();
  const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
  return { fixture, button };
}

describe('Tooltip', () => {
  it('does not describe a trigger whose aria-label is the tooltip text', () => {
    const { button } = setup((host) => host.ariaLabel.set('Next'));
    expect(button.hasAttribute('aria-describedby')).toBe(false);
  });

  it('does not describe a trigger whose text content is the tooltip text', () => {
    const { button } = setup((host) => (host.content = 'Next'));
    expect(button.hasAttribute('aria-describedby')).toBe(false);
  });

  it('describes a trigger that the tooltip text adds to', () => {
    const { button } = setup((host) => host.ariaLabel.set('Go forward'));
    expect(button.hasAttribute('aria-describedby')).toBe(true);
  });

  it('sets aria-keyshortcuts even without a description, and removes it when disabled', () => {
    const { fixture, button } = setup((host) => {
      host.ariaLabel.set('Next');
      host.keys.set('ArrowRight');
    });
    expect(button.getAttribute('aria-keyshortcuts')).toBe('ArrowRight');

    fixture.componentInstance.enabled.set(false);
    fixture.detectChanges();
    expect(button.hasAttribute('aria-keyshortcuts')).toBe(false);
  });
});
