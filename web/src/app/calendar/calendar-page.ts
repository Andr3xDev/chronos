import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TimeGrid } from './grid/time-grid';
import { CalendarToolbar } from './toolbar/calendar-toolbar';

@Component({
  selector: 'app-calendar-page',
  imports: [CalendarToolbar, TimeGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-calendar-toolbar />
    <app-time-grid />
  `,
  styleUrl: './calendar-page.css',
})
export class CalendarPage {}
