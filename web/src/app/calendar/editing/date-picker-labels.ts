import { TranslationKey } from '../../i18n/en';
import { DatePickerLabels } from '../../ui/date-picker/date-picker';

export function datePickerLabels(t: (key: TranslationKey) => string): DatePickerLabels {
  return {
    calendar: t('editor.datePicker.calendar'),
    previousMonth: t('editor.datePicker.previousMonth'),
    nextMonth: t('editor.datePicker.nextMonth'),
    today: t('editor.datePicker.today'),
    chooseYear: t('editor.datePicker.chooseYear'),
    previousYears: t('editor.datePicker.previousYears'),
    nextYears: t('editor.datePicker.nextYears'),
  };
}
