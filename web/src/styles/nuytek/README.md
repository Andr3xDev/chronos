# nuytek files

Chronos consumes the nuytek design system (source of truth, outside this repo) as vendored files. Do not edit them by hand.

| File          | Origin                                              | How it is used                                               |
| ------------- | --------------------------------------------------- | ------------------------------------------------------------ |
| `tokens.json` | `<nuytek>/tokens.json`, copied unmodified           | Input of the generator                                       |
| `tokens.css`  | Generated from `tokens.json` (`pnpm tokens`)        | Theme colors, spacing, type, motion as CSS custom properties |
| `bundle.css`  | `<nuytek>/components/bundle.css`, copied unmodified | Styles of every nuytek component (`nt-*` classes)            |

Both CSS files are imported by `src/styles.css`. They are excluded from Prettier and from the style guard (stylelint).

## Update

1. Copy `tokens.json` and `components/bundle.css` from the nuytek folder over these two files.
2. Run `pnpm --dir web tokens` and commit the regenerated `tokens.css`.
3. Run `pnpm --dir web lint`, which fails if the app's CSS uses a custom property that no longer exists.

`tokens.css` differs from nuytek's own `tokens.css` on purpose: nuytek's file lacks the `--type-<style>-size|line|weight` variables that `bundle.css` reads, so the generator emits them (the `--text-<style>` shorthands stay). It also sets `color-scheme` per theme.
