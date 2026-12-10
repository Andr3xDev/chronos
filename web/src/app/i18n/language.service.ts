import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { TranslationKey } from './en';
import { Language, resolveText } from './language';

const STORAGE_KEY = 'chronos.language';
const DEFAULT_LANGUAGE: Language = 'EN';
const LANGUAGES: readonly Language[] = ['EN', 'ES'];

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly languageState = signal(this.readStoredLanguage());

  readonly language = this.languageState.asReadonly();

  constructor() {
    effect(() => {
      this.document.documentElement.lang = this.languageState() === 'ES' ? 'es' : 'en';
    });
  }

  setLanguage(language: Language): void {
    this.languageState.set(language);
    try {
      this.document.defaultView?.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Storage is unavailable or full: the choice still applies until the page closes.
    }
  }

  /** Reads the language signal, so an OnPush template that calls it updates on a switch. */
  t(key: TranslationKey): string {
    return resolveText(this.languageState(), key);
  }

  private readStoredLanguage(): Language {
    try {
      const stored = this.document.defaultView?.localStorage.getItem(STORAGE_KEY);
      return LANGUAGES.find((language) => language === stored) ?? DEFAULT_LANGUAGE;
    } catch {
      return DEFAULT_LANGUAGE;
    }
  }
}
