import { parseTime } from './parse-time';

describe('parseTime', () => {
  it.each([
    ['930 pm', 21 * 60 + 30],
    ['9:30 pm', 21 * 60 + 30],
    ['9:30 PM', 21 * 60 + 30],
    ['21:30', 21 * 60 + 30],
    ['930', 9 * 60 + 30],
    ['0930', 9 * 60 + 30],
    ['2130', 21 * 60 + 30],
    ['12 am', 0],
    ['12 pm', 12 * 60],
    ['9', 9 * 60],
    ['9 p. m.', 21 * 60],
    ['9:05 a. m.', 9 * 60 + 5],
    ['  7.15p  ', 19 * 60 + 15],
  ])('reads %j as minute %i', (text, minute) => {
    expect(parseTime(text)).toBe(minute);
  });

  it.each(['24:00', '13 pm', '0 am', '9:60', 'abc', '', '9:3', '1:2:3'])('rejects %j', (text) => {
    expect(parseTime(text)).toBeNull();
  });
});
