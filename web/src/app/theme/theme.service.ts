import { DOCUMENT, DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemePreference = 'SYSTEM' | 'DARK' | 'LIGHT';
/** nuytek theme ids: Nadir is dark, Zenit is light. */
export type Theme = 'nadir' | 'zenit';

// The same key is read by the inline script in index.html, before the first paint.
const STORAGE_KEY = 'chronos.theme-preference';
const DEFAULT_PREFERENCE: ThemePreference = 'DARK';
const PREFERENCES: readonly ThemePreference[] = ['SYSTEM', 'DARK', 'LIGHT'];
const LIGHT_SCHEME_QUERY = '(prefers-color-scheme: light)';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly lightSchemeQuery = this.findLightSchemeQuery();

  private readonly preferenceState = signal(this.readStoredPreference());
  private readonly systemPrefersLight = signal(this.lightSchemeQuery?.matches ?? false);

  readonly preference = this.preferenceState.asReadonly();
  readonly theme = computed<Theme>(() => {
    const preference = this.preferenceState();
    const light = preference === 'LIGHT' || (preference === 'SYSTEM' && this.systemPrefersLight());
    return light ? 'zenit' : 'nadir';
  });

  constructor() {
    const onSystemChange = (event: MediaQueryListEvent) =>
      this.systemPrefersLight.set(event.matches);
    this.lightSchemeQuery?.addEventListener('change', onSystemChange);
    inject(DestroyRef).onDestroy(() =>
      this.lightSchemeQuery?.removeEventListener('change', onSystemChange),
    );

    effect(() => this.document.documentElement.setAttribute('data-theme', this.theme()));
  }

  setPreference(preference: ThemePreference): void {
    this.preferenceState.set(preference);
    try {
      this.document.defaultView?.localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // Storage is unavailable or full: the choice still applies until the page closes.
    }
  }

  /** An app initializer creates this service, so a missing or throwing `matchMedia` must not stop the boot: treat it as a dark OS. */
  private findLightSchemeQuery(): MediaQueryList | undefined {
    try {
      return this.document.defaultView?.matchMedia(LIGHT_SCHEME_QUERY);
    } catch {
      return undefined;
    }
  }

  private readStoredPreference(): ThemePreference {
    try {
      const stored = this.document.defaultView?.localStorage.getItem(STORAGE_KEY);
      return PREFERENCES.find((preference) => preference === stored) ?? DEFAULT_PREFERENCE;
    } catch {
      return DEFAULT_PREFERENCE;
    }
  }
}
