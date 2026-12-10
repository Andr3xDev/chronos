import { resolveText } from './language';

describe('resolveText', () => {
  it('uses the Spanish text in Spanish', () => {
    expect(resolveText('ES', 'nav.calendar')).toBe('Calendario');
  });

  it('falls back to English when the Spanish dictionary lacks the key', () => {
    expect(resolveText('ES', 'nav.calendar', {})).toBe('Calendar');
  });

  it('ignores the Spanish dictionary in English', () => {
    expect(resolveText('EN', 'nav.calendar', { 'nav.calendar': 'Calendario' })).toBe('Calendar');
  });
});
