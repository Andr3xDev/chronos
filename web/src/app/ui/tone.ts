/** The shared nuytek color vocabulary. Each component accepts the subset that nuytek allows for it. */
export type Tone =
  'neutral' | 'accent' | 'accent-secondary' | 'info' | 'success' | 'warning' | 'danger';

export type CategoryTone = 'category-yellow' | 'category-purple' | 'category-pink';

export type StateTone = Exclude<Tone, 'accent' | 'accent-secondary'>;
