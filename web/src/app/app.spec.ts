import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('routes', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter(routes)] }));

  it.each(['/', '/calendars'])('redirects %s to the calendar page', async (url) => {
    const harness = await RouterTestingHarness.create(url);

    expect(TestBed.inject(Router).url).toBe('/calendar');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Calendar');
  });

  it.each([
    ['/settings', 'Settings'],
    ['/customize', 'Customize'],
  ])('renders %s with its heading', async (url, heading) => {
    const harness = await RouterTestingHarness.create(url);

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(heading);
  });
});
