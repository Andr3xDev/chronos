import { JsonPipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { Badge } from '../badge/badge';
import { Button } from '../button/button';
import { Card } from '../card/card';
import { Chip } from '../chip/chip';
import { ChoiceOption } from '../choice-option';
import { Combobox } from '../combobox/combobox';
import { DatePicker, DatePickerLabels } from '../date-picker/date-picker';
import { Dialog } from '../dialog/dialog';
import { ICON_NAMES, Icon } from '../icon/icon';
import { IconButton } from '../icon-button/icon-button';
import { Keycap } from '../keycap/keycap';
import { Link } from '../link/link';
import { MenuButton, MenuOption } from '../menu-button/menu-button';
import { Notice } from '../notice/notice';
import { PageHeader } from '../page-header/page-header';
import { Segmented } from '../segmented/segmented';
import { Select } from '../select/select';
import { SettingRow } from '../setting-row/setting-row';
import { Skeleton } from '../skeleton/skeleton';
import { TextField } from '../text-field/text-field';
import { Tooltip } from '../tooltip/tooltip';
import { ToastService } from '../toast/toast.service';
import { CategoryTone, StateTone, Tone } from '../tone';

const SEARCH_LATENCY_MS = 400;
const LINEAR_ISSUES: readonly ChoiceOption[] = [
  { value: 'IO-565', label: 'IO-565 Map nuytek components' },
  { value: 'IO-566', label: 'IO-566 Define the data models' },
  { value: 'IO-591', label: 'IO-591 Set up the CI pipelines' },
  { value: 'IO-602', label: 'IO-602 Café sync settings' },
];

/** Development-only catalogue of every ui component and state, rendered in both themes. */
@Component({
  selector: 'app-ui-gallery',
  imports: [
    JsonPipe,
    NgTemplateOutlet,
    FormField,
    Badge,
    Button,
    Card,
    Chip,
    Combobox,
    DatePicker,
    Dialog,
    Icon,
    IconButton,
    Keycap,
    Link,
    MenuButton,
    Notice,
    PageHeader,
    Segmented,
    Select,
    SettingRow,
    Skeleton,
    TextField,
    Tooltip,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './ui-gallery.css',
  templateUrl: './ui-gallery.html',
})
export class UiGallery {
  protected readonly themes = ['nadir', 'zenit'] as const;
  protected readonly iconNames = ICON_NAMES;
  protected readonly sizes = ['md', 'sm'] as const;
  protected readonly variants = ['primary', 'secondary', 'ghost', 'danger'] as const;
  protected readonly tones: Tone[] = [
    'neutral',
    'accent',
    'accent-secondary',
    'info',
    'success',
    'warning',
    'danger',
  ];
  protected readonly categoryTones: CategoryTone[] = [
    'category-yellow',
    'category-purple',
    'category-pink',
  ];
  protected readonly stateTones: StateTone[] = ['neutral', 'info', 'success', 'warning', 'danger'];

  protected readonly name = signal('');
  protected readonly profile = form(this.name, (path) => {
    required(path, { message: 'Enter a name.' });
  });

  protected readonly viewOptions: ChoiceOption[] = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ];
  protected readonly view = signal<string | null>('week');

  protected readonly actionsMenu: MenuOption[] = [
    { value: 'edit', label: 'Edit', icon: 'plus' },
    { value: 'duplicate', label: 'Duplicate' },
    { value: 'archive', label: 'Archive', disabled: true },
    { value: 'delete', label: 'Delete', icon: 'close', tone: 'danger' },
  ];
  protected readonly lastAction = signal('none');

  protected readonly weekStartOptions: ChoiceOption[] = [
    { value: 'monday', label: 'Monday' },
    { value: 'sunday', label: 'Sunday' },
  ];
  protected readonly weekStart = signal<string | null>('monday');

  protected readonly calendarOptions: ChoiceOption[] = [
    { value: 'work', label: 'Work' },
    { value: 'personal', label: 'Personal' },
    { value: 'family', label: 'Family' },
    { value: 'sports', label: 'Sports' },
    { value: 'study', label: 'Study' },
    { value: 'travel', label: 'Travel' },
    { value: 'health', label: 'Health' },
    { value: 'finance', label: 'Finance', disabled: true },
    { value: 'home', label: 'Home' },
    { value: 'friends', label: 'Friends' },
    { value: 'cafe', label: 'Café' },
  ];
  protected readonly calendar = signal<string | null>('personal');

  protected readonly linkedIssues = signal<readonly ChoiceOption[]>([]);
  protected readonly issue = signal<string | null>(null);

  protected readonly datePickerLabels: DatePickerLabels = {
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    today: 'Today',
    chooseYear: 'Choose year',
    previousYears: 'Previous years',
    nextYears: 'Next years',
    calendar: 'Calendar',
  };
  protected readonly datePickerLabelsEs: DatePickerLabels = {
    previousMonth: 'Mes anterior',
    nextMonth: 'Mes siguiente',
    today: 'Hoy',
    chooseYear: 'Elegir año',
    previousYears: 'Años anteriores',
    nextYears: 'Años siguientes',
    calendar: 'Calendario',
  };
  /** A fixed day, so the gallery looks the same on any date. */
  protected readonly galleryToday = '2026-12-08';
  protected readonly dueDate = signal<string | null>('2026-12-10');

  protected readonly draft = signal({
    title: '',
    calendar: null as string | null,
    due: null as string | null,
    issue: null as string | null,
  });
  protected readonly draftForm = form(this.draft, (path) => {
    required(path.title, { message: 'Enter a title.' });
    required(path.calendar, { message: 'Choose a calendar.' });
    required(path.due, { message: 'Choose a day.' });
    required(path.issue, { message: 'Link an issue.' });
  });

  /** Which theme panel has its dialog open: the gallery shows the catalogue twice. */
  protected readonly dialogOpen = signal<string | null>(null);
  protected readonly nestedDialogOpen = signal<string | null>(null);

  private readonly toasts = inject(ToastService);

  constructor() {
    this.profile().markAsTouched();
  }

  /** A stand-in for a request: the answer arrives a moment after the person stops typing. */
  protected searchIssues(query: string): void {
    const needle = query.toLowerCase();
    setTimeout(
      () =>
        this.linkedIssues.set(
          LINEAR_ISSUES.filter((issue) => issue.label.toLowerCase().includes(needle)),
        ),
      SEARCH_LATENCY_MS,
    );
  }

  protected showToast(tone: StateTone, withAction = false): void {
    this.toasts.show({
      tone,
      title: tone === 'neutral' ? 'Copied to the clipboard' : `Event ${tone}`,
      description: withAction ? undefined : 'A short sentence with what happened next.',
      action: withAction ? { label: 'Undo', run: () => this.lastAction.set('undone') } : undefined,
    });
  }
}
