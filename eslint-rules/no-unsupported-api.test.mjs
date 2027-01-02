// SPDX-License-Identifier: MIT
/**
 * Tests for the no-unsupported-api ESLint rule
 */
import rule from './no-unsupported-api.mjs'
import tsParser from '@typescript-eslint/parser'
import { RuleTester } from 'eslint'
import globals from 'globals'

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    ecmaVersion: 2022,
    sourceType: 'module',
    globals: globals.browser,
  },
})

const chrome120 = [{ browsers: ['chrome 120', 'firefox 128'] }]

ruleTester.run('no-unsupported-api', rule, {
  valid: [
    // ✓ Static member supported by every target
    { code: `URL.canParse('https://x.com')`, options: chrome120 },
    // ✓ Global function and constructor supported by every target
    { code: `fetch('/'); new Proxy({}, {})`, options: chrome120 },
    // ✓ Prototype member supported by every target
    { code: `XMLHttpRequest.prototype.open`, options: chrome120 },
    // ✓ Global accessed through window
    { code: `window.fetch('/')`, options: chrome120 },
    // ✓ Shadowed global is not the built-in
    {
      code: `const URL = { parse: () => null }; URL.parse('x')`,
      options: chrome120,
    },
    // ✓ Type-only reference never runs
    {
      code: `type Clone = typeof structuredClone`,
      options: [{ browsers: ['chrome 90'] }],
    },
    // ✓ Feature detection with typeof
    {
      code: `if (typeof URL.parse === 'function') {}`,
      options: chrome120,
    },
    // ✓ Unknown globals are ignored
    { code: `__DEV__ && MediaHarvest.foo`, options: chrome120 },
    // ✓ Supported once every target catches up
    { code: `URL.parse('x')`, options: [{ browsers: ['chrome 126'] }] },
  ],
  invalid: [
    // ✗ Static web API member newer than a target
    {
      code: `URL.parse('x')`,
      options: chrome120,
      errors: [
        {
          messageId: 'unsupported',
          data: { api: 'URL.parse', browsers: 'chrome 120 (added in 126)' },
        },
      ],
    },
    // ✗ Every unsupported target is listed
    {
      code: `URL.parse('x')`,
      options: [{ browsers: ['chrome 120', 'firefox 125'] }],
      errors: [
        {
          messageId: 'unsupported',
          data: {
            api: 'URL.parse',
            browsers: 'chrome 120 (added in 126), firefox 125 (added in 126)',
          },
        },
      ],
    },
    // ✗ Static ECMAScript built-in member
    {
      code: `Promise.withResolvers()`,
      options: [{ browsers: ['chrome 118'] }],
      errors: [
        {
          messageId: 'unsupported',
          data: {
            api: 'Promise.withResolvers',
            browsers: 'chrome 118 (added in 119)',
          },
        },
      ],
    },
    // ✗ Global function
    {
      code: `structuredClone({})`,
      options: [{ browsers: ['chrome 90'] }],
      errors: [
        {
          messageId: 'unsupported',
          data: {
            api: 'structuredClone',
            browsers: 'chrome 90 (added in 98)',
          },
        },
      ],
    },
    // ✗ Global reached through window / globalThis
    {
      code: `window.structuredClone({}); globalThis.URL.parse('x')`,
      options: [{ browsers: ['chrome 90'] }],
      errors: [
        {
          messageId: 'unsupported',
          data: {
            api: 'structuredClone',
            browsers: 'chrome 90 (added in 98)',
          },
        },
        {
          messageId: 'unsupported',
          data: { api: 'URL.parse', browsers: 'chrome 90 (added in 126)' },
        },
      ],
    },
  ],
})

// eslint-disable-next-line no-console
console.log('All rule tests passed!')
