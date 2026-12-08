import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dialog } from './dialog';

@Component({
  imports: [Dialog],
  template: `
    <app-dialog heading="First" [(open)]="first" />
    <app-dialog heading="Second" [(open)]="second" />
  `,
})
class Host {
  readonly first = signal(false);
  readonly second = signal(false);
}

describe('Dialog', () => {
  it('answers Escape only when it is the topmost layer', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
    };
    const panes = () => [...document.querySelectorAll<HTMLElement>('.cdk-overlay-pane')];
    // Not bubbling, so only the dialog's own listener answers, not the CDK's one on the body.
    const escape = (pane: HTMLElement) =>
      pane.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));

    host.first.set(true);
    await settle();
    host.second.set(true);
    await settle();
    const [firstPane, secondPane] = panes();

    escape(firstPane);
    await settle();
    expect(host.first()).toBe(true);

    escape(secondPane);
    await settle();
    expect(host.second()).toBe(false);

    escape(firstPane);
    await settle();
    expect(host.first()).toBe(false);
  });
});
