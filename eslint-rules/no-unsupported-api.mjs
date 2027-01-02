// SPDX-License-Identifier: MIT
/**
 * ESLint rule to forbid built-in APIs that a browserslist target does not ship natively.
 *
 * Rule: Global APIs (`structuredClone`), their static members (`URL.parse`) and
 * prototype members (`XMLHttpRequest.prototype.open`) must be supported by every
 * target, according to @mdn/browser-compat-data. Meant for code that cannot be
 * polyfilled, such as scripts injected into the page's MAIN world.
 *
 * Instance calls (`arr.findLast()`) need type information and are not checked.
 *
 * @example
 * // ✓ Correct (chrome >= 120)
 * URL.canParse(url)
 *
 * // ✗ Incorrect (chrome >= 120)
 * URL.parse(url)  // Added in Chrome 126
 */
import bcd from '@mdn/browser-compat-data' with { type: 'json' }
import browserslist from 'browserslist'

/** browserslist name → @mdn/browser-compat-data browser id */
const BCD_BROWSER = {
  chrome: 'chrome',
  edge: 'edge',
  firefox: 'firefox',
  safari: 'safari',
  opera: 'opera',
  ios_saf: 'safari_ios',
  and_chr: 'chrome_android',
  and_ff: 'firefox_android',
  samsung: 'samsunginternet_android',
}

const GLOBAL_OBJECTS = new Set(['window', 'globalThis', 'self'])

export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow built-in APIs that a browserslist target does not support natively',
      category: 'Possible Errors',
    },
    schema: [
      {
        type: 'object',
        properties: {
          browsers: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      unsupported: '"{{ api }}" is not supported by {{ browsers }}',
    },
  },
  create(context) {
    const targets = getMinimumTargets(
      browserslist(context.options[0]?.browsers, { path: context.filename })
    )

    return {
      'Program:exit'() {
        for (const ref of getGlobalReferences(context)) {
          if (isTypeOnly(ref)) continue

          const { path, node } = getAccessPath(ref.identifier)
          if (isTypeofOperand(node)) continue

          const found = findCompat(path)
          if (!found) continue

          const unsupported = getUnsupported(found.compat, targets)
          if (unsupported.length === 0) continue

          context.report({
            node,
            messageId: 'unsupported',
            data: { api: found.api, browsers: unsupported.join(', ') },
          })
        }
      },
    }
  },
}

/**
 * Lowest version per browser, e.g. `{ chrome: 120, firefox: 128 }`
 * @param {string[]} browsers
 */
function getMinimumTargets(browsers) {
  const targets = new Map()
  for (const entry of browsers) {
    const [name, version] = entry.split(' ')
    const id = BCD_BROWSER[name]
    const min = parseFloat(version)
    if (!id || Number.isNaN(min)) continue
    if (!targets.has(id) || min < targets.get(id).min) {
      targets.set(id, { name, min })
    }
  }
  return targets
}

/**
 * References to globals that are not shadowed by a local binding,
 * including globals declared via `languageOptions.globals`.
 */
function getGlobalReferences(context) {
  const globalScope = context.sourceCode.scopeManager.globalScope
  return [
    ...globalScope.through,
    ...globalScope.variables
      .filter(variable => variable.defs.length === 0)
      .flatMap(variable => variable.references),
  ]
}

/**
 * Walk `a.b.c` upward from the global identifier.
 * `window.URL.parse` → `{ path: ['URL', 'parse'], node: <window.URL.parse> }`
 */
function getAccessPath(identifier) {
  const path = [identifier.name]
  let node = identifier
  while (
    node.parent.type === 'MemberExpression' &&
    node.parent.object === node &&
    !node.parent.computed &&
    path.length < 4
  ) {
    node = node.parent
    path.push(node.property.name)
  }
  while (GLOBAL_OBJECTS.has(path[0]) && path.length > 1) path.shift()
  return { path, node }
}

/** `type T = typeof fetch` names a value but never runs it. */
function isTypeOnly(ref) {
  if (ref.isValueReference === false) return true
  for (let node = ref.identifier.parent; node; node = node.parent) {
    if (node.type === 'TSTypeQuery') return true
  }
  return false
}

function isTypeofOperand(node) {
  return (
    node.parent.type === 'UnaryExpression' && node.parent.operator === 'typeof'
  )
}

/**
 * Most specific compat record for an access path.
 * @param {string[]} path
 * @returns {{ api: string, compat: object } | undefined}
 */
function findCompat([name, member, prototypeMember]) {
  const builtin = bcd.javascript.builtins[name]
  const webApi = bcd.api[name]

  const memberRecord =
    member === 'prototype'
      ? prototypeMember &&
        (builtin?.[prototypeMember] ?? webApi?.[prototypeMember])
      : member && (builtin?.[member] ?? webApi?.[`${member}_static`])
  if (memberRecord?.__compat) {
    const api =
      member === 'prototype'
        ? `${name}.prototype.${prototypeMember}`
        : `${name}.${member}`
    return { api, compat: memberRecord.__compat }
  }

  const globalRecord = builtin ?? webApi
  if (globalRecord?.__compat) {
    return { api: name, compat: globalRecord.__compat }
  }
}

/**
 * Targets whose minimum version lacks native support, e.g. `['chrome 120 (added in 126)']`
 */
function getUnsupported(compat, targets) {
  const unsupported = []
  for (const [id, { name, min }] of targets) {
    const support = compat.support[id]
    // No data for this browser: assume supported rather than guess.
    if (!support) continue

    const statements = [support]
      .flat()
      .filter(s => !s.flags && !s.prefix && !s.alternative_name)
    if (statements.some(s => isSupportedAt(s, min))) continue

    const added = statements.find(s => typeof s.version_added === 'string')
    unsupported.push(
      added && added.version_added !== 'preview'
        ? `${name} ${min} (added in ${parseVersion(added.version_added)})`
        : `${name} ${min}`
    )
  }
  return unsupported
}

function isSupportedAt(statement, version) {
  const { version_added: added, version_removed: removed } = statement
  // null means unknown: assume supported rather than guess.
  if (added === true || added === null) return true
  if (added === false || added === 'preview') return false
  if (version < parseVersion(added)) return false
  return typeof removed !== 'string' || version < parseVersion(removed)
}

/** `'126'` → 126, `'≤79'` → 79 */
function parseVersion(version) {
  return parseFloat(version.replace('≤', ''))
}
