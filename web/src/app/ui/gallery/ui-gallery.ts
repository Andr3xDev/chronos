import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { Badge } from '../badge/badge';
import { Button } from '../button/button';
import { Card } from '../card/card';
import { Chip } from '../chip/chip';
import { ICON_NAMES, Icon } from '../icon/icon';
import { IconButton } from '../icon-button/icon-button';
import { Link } from '../link/link';
import { Notice } from '../notice/notice';
import { PageHeader } from '../page-header/page-header';
import { SettingRow } from '../setting-row/setting-row';
import { Skeleton } from '../skeleton/skeleton';
import { TextField } from '../text-field/text-field';
import { CategoryTone, StateTone, Tone } from '../tone';

/** Development-only catalogue of every ui component and state, rendered in both themes. */
@Component({
  selector: 'app-ui-gallery',
  imports: [
    NgTemplateOutlet,
    FormField,
    Badge,
    Button,
    Card,
    Chip,
    Icon,
    IconButton,
    Link,
    Notice,
    PageHeader,
    SettingRow,
    Skeleton,
    TextField,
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

  constructor() {
    this.profile().markAsTouched();
  }
}
