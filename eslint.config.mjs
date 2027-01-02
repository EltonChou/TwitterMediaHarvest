// SPDX-License-Identifier: MIT
import noUnsupportedApi from './eslint-rules/no-unsupported-api.mjs'
import noUsingInReactFunctions from './eslint-rules/no-using-in-react-functions.mjs'
import requireMetricsFlag from './eslint-rules/require-metrics-flag.mjs'
import js from '@eslint/js'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import tsParser from '@typescript-eslint/parser'
import eslintConfigPrettier from 'eslint-config-prettier'
import reactHookPlugin from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      '**/build/**/*',
      '**/dist/**',
      '**/node_modules/**',
      '**/coverage/**',
      'webpack/loaders/**',
      'bdd-gen/**',
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx,js,jsx,cjs,mjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.jest,
      },
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      'require-metrics-flag': {
        rules: { 'require-metrics-flag': requireMetricsFlag },
      },
      'no-using-in-react-functions': {
        rules: { 'no-using-in-react-functions': noUsingInReactFunctions },
      },
    },
    rules: {
      'linebreak-style': ['error', 'unix'],
      quotes: ['error', 'single'],
      semi: ['error', 'never'],
      eqeqeq: ['error', 'always'],
      'no-console': 'warn',
      'require-metrics-flag/require-metrics-flag': 'error',
      'no-using-in-react-functions/no-using-in-react-functions': 'error',
      'sort-imports': [
        'error',
        {
          ignoreCase: false,
          ignoreDeclarationSort: true,
          ignoreMemberSort: false,
          memberSyntaxSortOrder: ['none', 'all', 'single', 'multiple'],
          allowSeparatedGroups: true,
        },
      ],
      // ponytail: syntactic only; misses React.useState and `[x, _]`.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'VariableDeclarator[id.type="ArrayPattern"][id.elements.length=1][init.callee.name="useState"]',
          message: 'useState without setter: use useRef or a constant.',
        },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  {
    files: ['**/utils/**/*.{js,mjs}'],
    rules: {
      'no-console': 'off',
    },
  },
  {
    // Runs in x.com's page world without polyfills, so only native APIs of every target.
    files: ['src/injections/**/*.ts'],
    ignores: ['**/*.test.ts'],
    plugins: {
      'no-unsupported-api': {
        rules: { 'no-unsupported-api': noUnsupportedApi },
      },
    },
    rules: { 'no-unsupported-api/no-unsupported-api': 'error' },
  },
  {
    files: ['src/**/*.tsx'],
    plugins: {
      'react-hooks': reactHookPlugin,
    },
    rules: { ...reactHookPlugin.configs['recommended-latest'].rules },
  },
  eslintConfigPrettier
)
