# ESLint Rule: require-metrics-flag

## Overview

Custom ESLint rule that enforces all metrics method calls (`metrics.count()`, `metrics.distribution()`, etc.) to be wrapped inside an `if (__METRICS__)` check. This prevents performance overhead from metrics collection in production builds where `__METRICS__` is `false`.

## Why This Rule?

- **Performance**: Metrics code should not execute in production builds
- **Consistency**: Ensures all metrics calls follow the same pattern
- **Type Safety**: Webpack define plugin statically replaces `__METRICS__` flag based on build mode

## Correct Usage

```typescript
// ✓ Always guard metrics calls with __METRICS__ check
if (__METRICS__) {
  metrics.count('download.success', 1)
}

if (__METRICS__) {
  metrics.distribution('search.results', count)
}
```

## Incorrect Usage

```typescript
// ✗ Missing __METRICS__ guard
metrics.count('event', 1) // ESLint Error!

// ✗ Wrong condition context
if (someOtherCondition) {
  metrics.count('event', 1) // ESLint Error!
}

// ✗ Bare metric call
function trackEvent() {
  metrics.count('event', 1) // ESLint Error!
}
```

## Supported Metrics Methods

The rule recognizes the following `metrics.*` methods that require guarding:

- `metrics.count()`
- `metrics.distribution()`
- `metrics.gauge()`

## Configuration

The rule is enabled in `eslint.config.mjs`:

```javascript
'require-metrics-flag/require-metrics-flag': 'error',
```

## Running the Rule

```bash
# Lint with the rule enabled
yarn lint

# ESLint will report violations:
# error  Metrics method "metrics.count" must be called within an "if (__METRICS__)" block
```

## Testing the Rule

```bash
# Run rule tests
node eslint-rules/require-metrics-flag.test.mjs
```

## Implementation Details

The rule uses ESLint's AST visitor pattern to:

1. Track when entering an `if (__METRICS__)` block
2. Check if `metrics.*` method calls are within that context
3. Report violations for unguarded metrics calls

It handles:

- Simple flag check: `if (__METRICS__)`
- Equality check: `if (__METRICS__ === true)`
- Nested metrics calls
- Multiple independent `__METRICS__` blocks

# ESLint Rule: no-using-in-react-functions

Disallows `using` / `await using` inside React components and hooks. React Compiler
rewrites those declarations as plain `const`, so the resource is never disposed.

A function counts as a component or hook when it is named `useX` or capitalized
(declaration or `const X = ...`), or is passed directly to `memo` / `forwardRef`
(bare or `React.`-qualified). Nested callbacks inside such functions are checked too.

```typescript
// ✗ Disposal silently dropped after compilation
function useThing() {
  return useCallback(async () => {
    await using stack = new AsyncDisposableStack()
  }, [])
}

// ✓ Keep `using` in a module-level function
async function withAsyncStack<T>(
  task: (s: AsyncDisposableStack) => Promise<T>
) {
  await using stack = new AsyncDisposableStack()
  return await task(stack)
}
```

```bash
node eslint-rules/no-using-in-react-functions.test.mjs
```

# ESLint Rule: no-unsupported-api

Disallows built-in APIs that some `.browserslistrc` target does not ship natively,
using `@mdn/browser-compat-data`. Enabled for `src/injections/`, which runs in the
page's MAIN world (shared with x.com) and is bundled without polyfills.

Checks globals (`structuredClone`), static members (`URL.parse`) and prototype
members (`XMLHttpRequest.prototype.open`), including via `window.` / `globalThis.`.
Shadowed names, type-only references and `typeof` feature checks are ignored.
Instance calls (`arr.findLast()`) need type information and are not checked.

```typescript
// ✗ Chrome/Edge 120 lack URL.parse (added in 126)
const url = URL.parse(href)

// ✓ Supported by every target
const url = URL.canParse(href) ? new URL(href) : undefined
```

```bash
node eslint-rules/no-unsupported-api.test.mjs
```
