// ch, vw, vh and the other viewport units are content measures and viewport caps, so they stay allowed.
const RAW_LENGTH_UNITS = [
  'px',
  'pt',
  'pc',
  'cm',
  'mm',
  'q',
  'in',
  'em',
  'rem',
  'ex',
  'rex',
  'cap',
  'rcap',
  'rch',
  'ic',
  'ric',
  'lh',
  'rlh',
];
const RAW_LENGTH = `/(^|[^\\w.-])-?\\d*\\.?\\d+(${RAW_LENGTH_UNITS.join('|')})\\b/i`;

/** @type {import('stylelint').Config} */
export default {
  plugins: ['./scripts/stylelint-known-custom-properties.mjs'],
  ignoreFiles: ['src/styles/nuytek/**', 'dist/**', 'node_modules/**'],
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': [
      'rgb',
      'rgba',
      'hsl',
      'hsla',
      'hwb',
      'lab',
      'lch',
      'oklab',
      'oklch',
      'color',
      'color-mix',
    ],
    'declaration-property-value-disallowed-list': { '/.*/': [RAW_LENGTH] },
    'chronos/known-custom-properties': true,
  },
};
