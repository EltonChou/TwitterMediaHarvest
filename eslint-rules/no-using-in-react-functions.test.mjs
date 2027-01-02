// SPDX-License-Identifier: MIT
/**
 * Tests for the no-using-in-react-functions ESLint rule
 */
import rule from './no-using-in-react-functions.mjs'
import tsParser from '@typescript-eslint/parser'
import { RuleTester } from 'eslint'

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, sourceType: 'module' },
})

const error = { messageId: 'usingInReactFunction' }

ruleTester.run('no-using-in-react-functions', rule, {
  valid: [
    {
      name: 'module-level function',
      code: `async function helper() { await using s = new AsyncDisposableStack() }`,
    },
    {
      name: 'lowercase arrow',
      code: `const helper = () => { using s = new DisposableStack() }`,
    },
    {
      name: 'callback passed to a non-React call',
      code: `run(() => { using s = new DisposableStack() })`,
    },
    {
      name: 'hook calling a module-level helper',
      code: `
        async function withStack(task) { await using s = new AsyncDisposableStack(); return task(s) }
        function useA() { return () => withStack(async s => s.defer(() => {})) }
      `,
    },
  ],
  invalid: [
    {
      name: 'hook declaration',
      code: `function useA() { using s = new DisposableStack() }`,
      errors: [error],
    },
    {
      name: 'hook arrow',
      code: `const useA = () => { using s = new DisposableStack() }`,
      errors: [error],
    },
    {
      name: 'nested callback in hook',
      code: `function useA() { return useCallback(async () => { await using s = new AsyncDisposableStack() }, []) }`,
      errors: [error],
    },
    {
      name: 'component declaration',
      code: `function Comp() { using s = new DisposableStack() }`,
      errors: [error],
    },
    {
      name: 'component arrow',
      code: `const Comp = () => { using s = new DisposableStack() }`,
      errors: [error],
    },
    {
      name: 'memo-wrapped anonymous component',
      code: `export default memo(() => { using s = new DisposableStack() })`,
      errors: [error],
    },
    {
      name: 'React.memo-wrapped component',
      code: `const C = React.memo(function () { using s = new DisposableStack() })`,
      errors: [error],
    },
    {
      name: 'forwardRef-wrapped component',
      code: `export default forwardRef((props, ref) => { using s = new DisposableStack() })`,
      errors: [error],
    },
    {
      name: 'memo(forwardRef(...))',
      code: `const C = memo(forwardRef((props, ref) => { using s = new DisposableStack() }))`,
      errors: [error],
    },
  ],
})

// eslint-disable-next-line no-console
console.log('All rule tests passed!')
