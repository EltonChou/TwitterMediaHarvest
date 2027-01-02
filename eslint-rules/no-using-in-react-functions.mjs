// SPDX-License-Identifier: MIT
/**
 * ESLint rule: no `using` / `await using` inside React components or hooks.
 *
 * React Compiler rewrites `using` there as a plain `const`, so the resource is
 * never disposed. Move the declaration into a module-level function instead.
 *
 * A function counts as a component or hook when it is named `useX` or
 * capitalized (declaration or `const X = ...`), or is passed directly to
 * `memo` / `forwardRef` (bare or `React.`-qualified).
 */

const REACT_NAME = /^(use[A-Z]|[A-Z])/
const WRAPPERS = new Set(['memo', 'forwardRef'])

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow `using` declarations inside components and hooks',
    },
    messages: {
      usingInReactFunction:
        'React Compiler drops `using` disposal in components/hooks. Move it into a module-level function.',
    },
    schema: [],
  },
  create(context) {
    return {
      VariableDeclaration(node) {
        if (node.kind !== 'using' && node.kind !== 'await using') return
        if (context.sourceCode.getAncestors(node).some(isReactFunction)) {
          context.report({ node, messageId: 'usingInReactFunction' })
        }
      },
    }
  },
}

function isReactFunction(node) {
  if (
    node.type !== 'FunctionDeclaration' &&
    node.type !== 'FunctionExpression' &&
    node.type !== 'ArrowFunctionExpression'
  ) {
    return false
  }
  if (node.id && REACT_NAME.test(node.id.name)) return true

  const { parent } = node
  if (
    parent.type === 'VariableDeclarator' &&
    parent.init === node &&
    parent.id.type === 'Identifier'
  ) {
    return REACT_NAME.test(parent.id.name)
  }
  return parent.type === 'CallExpression' && isWrapperCall(parent)
}

function isWrapperCall({ callee }) {
  if (callee.type === 'Identifier') return WRAPPERS.has(callee.name)
  return (
    callee.type === 'MemberExpression' &&
    callee.object.type === 'Identifier' &&
    callee.object.name === 'React' &&
    callee.property.type === 'Identifier' &&
    WRAPPERS.has(callee.property.name)
  )
}
