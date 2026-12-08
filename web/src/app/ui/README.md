# UI components

Angular implementations of [nuytek](../../styles/nuytek/README.md) components. nuytek ships React; the look comes from its own `bundle.css` (the `nt-*` classes), and these components only reimplement the behavior. Standalone, signals, OnPush.

Native elements stay native: `Button`, `IconButton` and `Link` are attributes on `<button>` or `<a>`, so `routerLink`, `type` and ARIA keep working. `disabled`, `type` and `loading` apply to `<button>` only: HTML cannot disable a link, so an action that can be unavailable must be a button. `Link` takes `newTabLabel` to open a new tab; setting it is what makes the link external and announces it to screen readers.

```html
<button app-button variant="primary" icon="plus" [loading]="saving()">{{ label }}</button>
<a app-button routerLink="/settings">Settings</a>
<button app-icon-button label="Close" icon="close" variant="ghost"></button>
```

Components hold no user-facing text: labels come in as inputs, so the app can be translated. The development gallery at `/ui` (`pnpm --dir web start`) shows every component in both themes. It is not part of the production build.

## Mapping

| nuytek     | Angular                                                                            |
| ---------- | ---------------------------------------------------------------------------------- |
| Button     | `button[app-button]`, `a[app-button]`                                              |
| IconButton | `button[app-icon-button]`, `a[app-icon-button]` (the tooltip arrives with Tooltip) |
| Link       | `a[app-link]`                                                                      |
| Chip       | `app-chip`                                                                         |
| Badge      | `app-badge`                                                                        |
| Card       | `app-card`                                                                         |
| SettingRow | `app-setting-row` (without `options`: that needs MenuButton)                       |
| TextField  | `app-text-field` (Signal Forms control)                                            |
| PageHeader | `app-page-header`                                                                  |
| Notice     | `app-notice`                                                                       |
| Skeleton   | `app-skeleton`                                                                     |
| Select     | pending                                                                            |
| Combobox   | pending                                                                            |
| DatePicker | pending                                                                            |
| MenuButton | pending                                                                            |
| Segmented  | pending                                                                            |
| Dialog     | pending                                                                            |
| Tooltip    | pending                                                                            |
| Toast      | pending                                                                            |

## Tokens and themes

- Every value comes from a token (`var(--space-16)`, `var(--accent)`, `var(--text-body)`). `pnpm --dir web lint` runs stylelint on the app's CSS and fails on raw colors, raw absolute and font-relative lengths (`px`, `rem`, `em`, ...; `ch`, `vw` and `vh` stay allowed), inline component `styles` and custom properties that do not exist.
- Component CSS goes in `.css` files so the guard covers it. Most components need none: nuytek's `bundle.css` already styles them.
- `ThemeService` (`src/app/theme`) owns the theme. The preference is `SYSTEM`, `DARK` (default) or `LIGHT`, kept in `localStorage`. The resolved theme is the `data-theme` attribute on `<html>`: `nadir` (dark) or `zenit` (light). An inline script in `index.html` applies it before the first paint.
- Where the tokens and `bundle.css` come from, and how to update them: [styles/nuytek/README.md](../../styles/nuytek/README.md).

## Candidates for nuytek

Pieces the mock needs that nuytek does not have. If a second app needs one, it becomes a component there.

- Time grid for the calendar.
- Event block (a timeboxed item on the grid).
- Expandable day header.
- Linear item row.
- Token color picker.
- Shortcut keycaps.
