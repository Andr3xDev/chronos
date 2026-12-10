import { describe, expect, it } from 'vitest';
import { TranslationKey } from '../../i18n/en';
import { Language, resolveText } from '../../i18n/language';
import { Weekday } from '../../ui/date-picker/plain-date';
import { NO_BREAK_SPACE } from '../time/format-time';
import { BookedText, bookedTitle } from './booked-text';

const bookedText = (language: Language): BookedText => {
  const t = (key: TranslationKey) => resolveText(language, key);
  return {
    meridiem: { am: t('calendar.am'), pm: t('calendar.pm') },
    booked: t('schedule.booked'),
    today: t('schedule.day.today'),
    tomorrow: t('schedule.day.tomorrow'),
    on: t('schedule.day.on'),
    weekdayName: (weekday: Weekday) => t(`calendar.weekday.${weekday}` as TranslationKey),
    monthName: (month) => t(`calendar.month.${month}` as TranslationKey),
  };
};

/** Bogota is UTC-5: `at(10, 13, 30)` is 1:30 PM on Dec 10. */
const at = (day: number, hour: number, minute = 0): number =>
  Date.UTC(2026, 11, day, hour + 5, minute);
const TODAY = '2026-12-10';
const nbsp = (text: string) => text.replaceAll(' ', NO_BREAK_SPACE);
const title = (startMs: number, endMs: number, language: Language = 'EN') =>
  bookedTitle({ startMs, endMs }, TODAY, bookedText(language));

describe('bookedTitle', () => {
  it('names today and shows the meridiem once', () => {
    expect(title(at(10, 13, 30), at(10, 14, 30))).toBe(`Booked 1:30–2:30${nbsp(' PM')} today`);
  });

  it('names tomorrow', () => {
    expect(title(at(11, 9), at(11, 10))).toBe(`Booked 9:00–10:00${nbsp(' AM')} tomorrow`);
  });

  it('names a later day with weekday, month and day', () => {
    expect(title(at(14, 9), at(14, 10))).toBe(`Booked 9:00–10:00${nbsp(' AM')} on Mon, Dec 14`);
  });

  it('shows both meridiems when the range crosses noon', () => {
    expect(title(at(10, 11, 30), at(10, 12, 30))).toBe(
      `Booked 11:30${nbsp(' AM')}–12:30${nbsp(' PM')} today`,
    );
  });

  it('shows both meridiems when the range crosses midnight', () => {
    expect(title(at(10, 23, 30), at(11, 0, 30))).toBe(
      `Booked 11:30${nbsp(' PM')}–12:30${nbsp(' AM')} today`,
    );
  });

  it('reads an end at midnight as 12 AM', () => {
    expect(title(at(10, 23), at(11, 0))).toBe(
      `Booked 11:00${nbsp(' PM')}–12:00${nbsp(' AM')} today`,
    );
  });

  it('shows both meridiems for a 24 hour event', () => {
    expect(title(at(10, 13), at(11, 13))).toBe(
      `Booked 1:00${nbsp(' PM')}–1:00${nbsp(' PM')} today`,
    );
  });

  it('decides the day in Bogota, not in UTC', () => {
    // 23:30 Bogota is already Dec 11 in UTC.
    expect(title(at(10, 23, 30), at(11, 0, 30))).toContain('today');
  });

  it('reads in Spanish', () => {
    const later = title(at(14, 9), at(14, 10), 'ES');
    expect(later).toMatch(/^Reservado 9:00–10:00/);
    expect(later).toMatch(/el lun 14 dic$/);
    expect(title(at(11, 9), at(11, 10), 'ES')).toContain('mañana');
  });
});
