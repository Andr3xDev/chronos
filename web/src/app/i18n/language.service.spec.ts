import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language.service';

const STORAGE_KEY = 'chronos.language';

describe('LanguageService', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to English when nothing is stored', () => {
    expect(TestBed.inject(LanguageService).language()).toBe('EN');
  });

  it('falls back to English when the stored value is not a language', () => {
    localStorage.setItem(STORAGE_KEY, 'FR');

    expect(TestBed.inject(LanguageService).language()).toBe('EN');
  });

  it('persists the language so a new instance reads it back', () => {
    TestBed.inject(LanguageService).setLanguage('ES');
    TestBed.resetTestingModule();

    const service = TestBed.inject(LanguageService);
    expect(service.language()).toBe('ES');
    expect(service.t('nav.calendar')).toBe('Calendario');
  });
});
