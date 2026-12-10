import { ChangeDetectionStrategy, Component } from '@angular/core';

/** A key as printed on a keyboard: `<kbd app-keycap>T</kbd>`. */
@Component({
  selector: 'kbd[app-keycap]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './keycap.css',
  template: `<ng-content />`,
})
export class Keycap {}
