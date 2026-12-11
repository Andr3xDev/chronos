import { TranslationKey } from '../../i18n/en';
import { interpolate } from '../../i18n/interpolate';
import { Language, resolveText } from '../../i18n/language';
import {
  Meridiem,
  NO_BREAK_SPACE,
  RangeText,
  formatClock,
  formatHour,
  formatRangeLabel,
} from './format-time';

const textFor = (language: Language) => (key: TranslationKey) => resolveText(language, key);

function rangeText(language: Language): RangeText {
  const t = textFor(language);
  return {
    monthName: (month) => t(`calendar.month.${month}` as TranslationKey),
    sameMonth: t('calendar.range.sameMonth'),
    crossMonth: t('calendar.range.crossMonth'),
    crossYear: t('calendar.range.crossYear'),
  };
}

const MERIDIEM: Meridiem = { am: 'AM', pm: 'PM' };
const nbsp = (text: string) => text.replace(' ', NO_BREAK_SPACE);

describe('format-time', () => {
  it('formats hour labels', () => {
    expect(formatHour(0, MERIDIEM)).toBe(nbsp('12 AM'));
    expect(formatHour(12, MERIDIEM)).toBe(nbsp('12 PM'));
    expect(formatHour(23, MERIDIEM)).toBe(nbsp('11 PM'));
  });

  it('formats a clock time with two-digit minutes', () => {
    expect(formatClock(13 * 60 + 5, MERIDIEM)).toBe(nbsp('1:05 PM'));
  });

  it('formats the end of the day as 12 AM', () => {
    expect(formatClock(1440, MERIDIEM)).toBe(nbsp('12:00 AM'));
  });

  it('labels a week inside one month', () => {
    const days = ['2026-12-08', '2026-12-14'];

    expect(formatRangeLabel(days, rangeText('EN'))).toBe('Dec 8 – 14, 2026');
    expect(formatRangeLabel(days, rangeText('ES'))).toBe('8 – 14 dic 2026');
  });

  it('labels a range across months', () => {
    const days = ['2026-11-29', '2026-12-05'];

    expect(formatRangeLabel(days, rangeText('EN'))).toBe('Nov 29 – Dec 5, 2026');
    expect(formatRangeLabel(days, rangeText('ES'))).toBe('29 nov – 5 dic 2026');
  });

  it('shows both years when the range crosses a year', () => {
    const days = ['2026-12-29', '2027-01-04'];

    expect(formatRangeLabel(days, rangeText('EN'))).toBe('Dec 29, 2026 – Jan 4, 2027');
    expect(formatRangeLabel(days, rangeText('ES'))).toBe('29 dic 2026 – 4 ene 2027');
  });
});

describe('interpolate', () => {
  it('fills placeholders and keeps unknown ones', () => {
    expect(interpolate('Widen {day} {other}', { day: 'Mon 8' })).toBe('Widen Mon 8 {other}');
  });
});
