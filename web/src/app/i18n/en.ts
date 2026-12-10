export const EN = {
  'nav.label': 'Pages',
  'nav.calendar': 'Calendar',
  'nav.settings': 'Settings',
  'common.customize': 'Customize',
  'settings.general': 'General',
  'settings.language': 'Language',
  'settings.theme': 'Theme',
  'settings.eventTypes': 'Event types and labels',
  'theme.system': 'System',
  'theme.dark': 'Dark',
  'theme.light': 'Light',
  'toast.languageSaved': 'Language saved',
  'toast.themeSaved': 'Theme saved',
  'toast.regionLabel': 'Notifications',
  'toast.dismiss': 'Dismiss',
} as const;

export type TranslationKey = keyof typeof EN;
