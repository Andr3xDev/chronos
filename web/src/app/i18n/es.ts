import { TranslationKey } from './en';

/** Partial on purpose: a key without a Spanish text shows the English one. */
export const ES: Partial<Record<TranslationKey, string>> = {
  'nav.label': 'Páginas',
  'nav.calendar': 'Calendario',
  'nav.settings': 'Configuración',
  'common.customize': 'Personalizar',
  'settings.general': 'General',
  'settings.language': 'Idioma',
  'settings.theme': 'Tema',
  'settings.eventTypes': 'Tipos de evento y etiquetas',
  'theme.system': 'Sistema',
  'theme.dark': 'Oscuro',
  'theme.light': 'Claro',
  'toast.languageSaved': 'Idioma guardado',
  'toast.themeSaved': 'Tema guardado',
  'toast.regionLabel': 'Notificaciones',
  'toast.dismiss': 'Cerrar',
};
