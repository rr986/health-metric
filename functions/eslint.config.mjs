import js from '@eslint/js';
import globals from 'globals';
export default [
  { ignores: ['node_modules/**', 'models/**', 'data/**', 'eslint.config.mjs'] },
  js.configs.recommended,
  { languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: globals.node } },
];
