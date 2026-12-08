import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

const STORAGE_KEY = 'chronos.theme-preference';

class FakeMediaQuery extends EventTarget {
  constructor(public matches: boolean) {
    super();
  }

  setMatches(matches: boolean): void {
    this.matches = matches;
    this.dispatchEvent(Object.assign(new Event('change'), { matches }));
  }
}

describe('ThemeService', () => {
  let systemQuery: FakeMediaQuery;

  const createService = () => {
    const service = TestBed.inject(ThemeService);
    TestBed.tick();
    return service;
  };
  const appliedTheme = () => document.documentElement.getAttribute('data-theme');

  beforeEach(() => {
    systemQuery = new FakeMediaQuery(false);
    vi.stubGlobal('matchMedia', () => systemQuery);
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute('data-theme');
  });

  it('defaults to dark when nothing is stored', () => {
    const service = createService();

    expect(service.preference()).toBe('DARK');
    expect(appliedTheme()).toBe('nadir');
  });

  it('restores the stored preference and ignores unknown values', () => {
    localStorage.setItem(STORAGE_KEY, 'LIGHT');
    expect(createService().theme()).toBe('zenit');

    TestBed.resetTestingModule();
    localStorage.setItem(STORAGE_KEY, 'sepia');
    expect(createService().preference()).toBe('DARK');
  });

  it('applies and stores a new preference', () => {
    const service = createService();

    service.setPreference('LIGHT');
    TestBed.tick();

    expect(appliedTheme()).toBe('zenit');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('LIGHT');
  });

  it('follows the operating system live only while the preference is SYSTEM', () => {
    const service = createService();
    service.setPreference('SYSTEM');

    systemQuery.setMatches(true);
    TestBed.tick();
    expect(appliedTheme()).toBe('zenit');

    systemQuery.setMatches(false);
    TestBed.tick();
    expect(appliedTheme()).toBe('nadir');

    service.setPreference('DARK');
    systemQuery.setMatches(true);
    TestBed.tick();
    expect(appliedTheme()).toBe('nadir');
  });

  it('treats the system as dark when matchMedia is missing or throws', () => {
    localStorage.setItem(STORAGE_KEY, 'SYSTEM');
    vi.stubGlobal('matchMedia', () => {
      throw new Error('unsupported');
    });

    expect(createService().theme()).toBe('nadir');
  });

  it('falls back to dark and keeps working when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    const service = createService();

    expect(service.preference()).toBe('DARK');
    expect(() => service.setPreference('LIGHT')).not.toThrow();
    expect(service.theme()).toBe('zenit');
  });
});
