import { TestBed } from '@angular/core/testing';
import { Calendar, CalendarLabels } from './calendar';

const labels: CalendarLabels = {
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  today: 'Today',
  chooseYear: 'Choose year',
  previousYears: 'Previous years',
  nextYears: 'Next years',
};

function setup(inputs: Record<string, string> = {}) {
  const fixture = TestBed.createComponent(Calendar);
  const inputsWithDefaults = { labels, locale: 'en-US', today: '2026-12-08', ...inputs };
  for (const [name, value] of Object.entries(inputsWithDefaults)) {
    fixture.componentRef.setInput(name, value);
  }
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  const query = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const press = (element: HTMLElement, key: string) =>
    element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  const yearRange = () => query('.nt-cal__month').textContent!.replace(/\s+/g, ' ').trim();
  return { fixture, calendar: fixture.componentInstance, query, press, yearRange };
}

describe('Calendar', () => {
  it('keeps one day in the Tab order and carries it across the month edge with the arrows', () => {
    const { fixture, query, press } = setup({ value: '2026-12-31' });

    press(query('[data-day="2026-12-31"]'), 'ArrowRight');
    fixture.detectChanges();

    expect(query('[data-day][tabindex="0"]').dataset['day']).toBe('2027-01-01');
    expect(query('.nt-cal__grid').getAttribute('aria-label')).toBe('January 2027');
  });

  it('gives focus to a day outside min and max but does not choose it', () => {
    const { fixture, calendar, query } = setup({ min: '2026-12-10' });

    query('[data-day="2026-12-05"]').click();
    fixture.detectChanges();

    expect(calendar.value()).toBeNull();
    expect(query('[data-day][tabindex="0"]').dataset['day']).toBe('2026-12-05');
  });

  it('pages the year grid by twelve and stops at the bounds, keeping focus inside', async () => {
    const { fixture, query, yearRange } = setup({
      value: '2026-12-08',
      min: '2020-01-01',
      max: '2040-12-31',
    });
    query('.nt-cal__month').click();
    fixture.detectChanges();
    const next = () => query<HTMLButtonElement>('[aria-label="Next years"]');

    expect(yearRange()).toBe('2016 – 2027');
    expect(query<HTMLButtonElement>('[aria-label="Previous years"]').disabled).toBe(true);

    next().click();
    fixture.detectChanges();
    expect(yearRange()).toBe('2028 – 2039');
    expect(next().disabled).toBe(false);

    next().click();
    fixture.detectChanges();
    expect(yearRange()).toBe('2040 – 2051');
    expect(next().disabled).toBe(true);
    await fixture.whenStable();
    expect(document.activeElement).toBe(query('.nt-cal__year[tabindex="0"]'));
  });

  it('ignores a year outside the bounds and keeps the month and day of the one it picks', () => {
    const { fixture, query } = setup({ value: '2026-12-08', max: '2026-12-31' });
    query('.nt-cal__month').click();
    fixture.detectChanges();
    const year = (text: string) =>
      [...fixture.nativeElement.querySelectorAll('.nt-cal__year')].find(
        (button: HTMLElement) => button.textContent!.trim() === text,
      ) as HTMLElement;

    year('2027').click();
    fixture.detectChanges();
    expect(query('.nt-cal__years')).not.toBeNull();

    year('2024').click();
    fixture.detectChanges();
    expect(query('.nt-cal__grid').getAttribute('aria-label')).toBe('December 2024');
  });

  it('goes back from the year grid with Escape, from any control, without leaving the calendar', () => {
    const { fixture, query, press } = setup({ value: '2026-12-08' });
    const escapes = vi.fn();
    document.addEventListener('keydown', escapes);

    query('.nt-cal__month').click();
    fixture.detectChanges();
    press(query('.nt-cal__month'), 'Escape');
    fixture.detectChanges();

    expect(query('.nt-cal__grid')).not.toBeNull();
    expect(escapes).not.toHaveBeenCalled();

    press(query('.nt-cal__month'), 'Escape');
    expect(escapes).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', escapes);
  });
});
