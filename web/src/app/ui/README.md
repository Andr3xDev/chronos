# UI components

Angular implementations of [nuytek](../../styles/nuytek/README.md) components. nuytek ships React; the look comes from its own `bundle.css` (the `nt-*` classes), and these components only reimplement the behavior. Standalone, signals, OnPush.

Native elements stay native: `Button`, `IconButton` and `Link` are attributes on `<button>` or `<a>`, so `routerLink`, `type` and ARIA keep working. `disabled`, `type` and the click blocking of `loading` apply to `<button>` only: HTML cannot disable a link, so an action that can be unavailable must be a button. `Link` takes `newTabLabel` to open a new tab; setting it is what makes the link external and announces it to screen readers.

```html
<button app-button variant="primary" icon="plus" [loading]="saving()">{{ label }}</button>
<a app-button routerLink="/settings">Settings</a>
<button app-icon-button label="Close" icon="close" variant="ghost"></button>
```

Components hold no user-facing text: labels come in as inputs, so the app can be translated. The development gallery at `/ui` (`pnpm --dir web start`) shows every component in both themes. It is not part of the production build.

## Mapping

| nuytek     | Angular                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------- |
| Button     | `button[app-button]`, `a[app-button]`                                                       |
| IconButton | `button[app-icon-button]`, `a[app-icon-button]` (its `label` is also its tooltip)           |
| Link       | `a[app-link]`                                                                               |
| Chip       | `app-chip`                                                                                  |
| Badge      | `app-badge`                                                                                 |
| Card       | `app-card`                                                                                  |
| SettingRow | `app-setting-row` (with `options` it draws its own MenuButton)                              |
| TextField  | `app-text-field` (Signal Forms control)                                                     |
| PageHeader | `app-page-header`                                                                           |
| Notice     | `app-notice`                                                                                |
| Skeleton   | `app-skeleton`                                                                              |
| Select     | `app-select` (Signal Forms control; Angular Aria combobox and listbox, CDK overlay)         |
| Combobox   | `app-combobox` (Signal Forms control; Angular Aria, async-friendly with `[filter]="false"`) |
| DatePicker | `app-date-picker` and `app-calendar` (Signal Forms control; value is a `YYYY-MM-DD` string) |
| MenuButton | `app-menu-button` (Angular Aria menu; `actions` or `choice` mode)                           |
| Segmented  | `app-segmented` (radio group, Signal Forms control)                                         |
| Dialog     | `app-dialog` (CDK dialog)                                                                   |
| Tooltip    | `[appTooltip]` directive; `app-icon-button` shows its `label` with it                       |
| Toast      | `ToastService.show()` and one `app-toast-region` at the app root                            |
| Keycap     | `kbd[app-keycap]` (a key as printed on a keyboard; projection only)                         |

Overlays (menu, lists, calendar, tooltip, dialog) render through the CDK into the `<body>`, ordered by nuytek's z-index tokens (`styles/overlay.css`). A component that opens one lists `OVERLAYS_BY_Z_INDEX` in its `providers`. Where Angular Aria or the CDK has no pattern (radio group, calendar grid), the keyboard is written in the component.

Left out on purpose: nuytek's Combobox can create a new value from what is typed. Chronos never creates Linear items, so `app-combobox` only chooses among the options it is given.

`app-toast-region` is mounted in `@defer (on idle)` so the CDK overlay code stays out of the first chunk. A toast shown before it loads waits for it and counts its time from when it is on screen.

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
