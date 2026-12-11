import { interpolate } from './interpolate';

describe('interpolate', () => {
  it('fills placeholders and keeps unknown ones', () => {
    expect(interpolate('Widen {day} {other}', { day: 'Mon 8' })).toBe('Widen Mon 8 {other}');
  });
});
