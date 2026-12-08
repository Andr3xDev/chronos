import { readFileSync } from 'node:fs';
import postcss from 'postcss';
import stylelint from 'stylelint';

const RULE_NAME = 'chronos/known-custom-properties';
const messages = stylelint.utils.ruleMessages(RULE_NAME, {
  unknown: (name) => `Unexpected unknown custom property "${name}" (not a nuytek token)`,
});

const USAGE = /var\(\s*(--[\w-]+)/g;

const declaredNames = (css) => {
  const names = [];
  postcss.parse(css).walkDecls(/^--/, (declaration) => names.push(declaration.prop));
  return names;
};
const nuytekNames = ['tokens.css', 'bundle.css'].flatMap((file) =>
  declaredNames(readFileSync(new URL(`../src/styles/nuytek/${file}`, import.meta.url), 'utf8')),
);

const ruleFunction = (enabled) => (root, result) => {
  if (!enabled) return;

  const known = new Set(nuytekNames);
  root.walkDecls(/^--/, (declaration) => known.add(declaration.prop));

  root.walkDecls((declaration) => {
    for (const [, name] of declaration.value.matchAll(USAGE)) {
      if (!known.has(name)) {
        stylelint.utils.report({
          result,
          ruleName: RULE_NAME,
          message: messages.unknown(name),
          node: declaration,
          word: name,
        });
      }
    }
  });
};
ruleFunction.ruleName = RULE_NAME;
ruleFunction.messages = messages;

export default stylelint.createPlugin(RULE_NAME, ruleFunction);
