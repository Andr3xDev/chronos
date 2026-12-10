import { TestBed } from '@angular/core/testing';
import {
  DEFAULT_WORKING_HOURS,
  WorkingHoursService,
  isValidWorkingRange,
} from './working-hours.service';

const STORAGE_KEY = 'chronos.working-hours';

describe('isValidWorkingRange', () => {
  it.each([
    [9, 18],
    [0, 24],
    [23, 24],
  ])('accepts %i to %i', (start, end) => {
    expect(isValidWorkingRange(start, end)).toBe(true);
  });

  it.each([
    [9, 9],
    [18, 9],
    [-1, 5],
    [24, 24],
    [0, 25],
    [8.5, 17],
  ])('rejects %f to %f', (start, end) => {
    expect(isValidWorkingRange(start, end)).toBe(false);
  });
});

describe('WorkingHoursService', () => {
  beforeEach(() => localStorage.clear());

  it('is off from 9 to 18 when nothing is stored', () => {
    const service = TestBed.inject(WorkingHoursService);

    expect([service.enabled(), service.startHour(), service.endHour()]).toEqual([false, 9, 18]);
  });

  it.each(['not json', 'null', '{"enabled":true,"startHour":18,"endHour":9}', '{"enabled":1}'])(
    'falls back to the default for the stored value %s',
    (stored) => {
      localStorage.setItem(STORAGE_KEY, stored);

      const service = TestBed.inject(WorkingHoursService);

      expect(service.enabled()).toBe(DEFAULT_WORKING_HOURS.enabled);
      expect(service.startHour()).toBe(DEFAULT_WORKING_HOURS.startHour);
      expect(service.endHour()).toBe(DEFAULT_WORKING_HOURS.endHour);
    },
  );

  it('persists a change, ignores an invalid hour and restores after a reload', () => {
    const service = TestBed.inject(WorkingHoursService);
    service.setEnabled(true);
    service.setStartHour(8);
    service.setEndHour(8);
    service.setEndHour(16);

    TestBed.resetTestingModule();
    const reloaded = TestBed.inject(WorkingHoursService);

    expect([reloaded.enabled(), reloaded.startHour(), reloaded.endHour()]).toEqual([true, 8, 16]);
  });
});
