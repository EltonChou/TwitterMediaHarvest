// SPDX-License-Identifier: MPL-2.0
type AnyFunction = (...args: never[]) => unknown

const withCount = <F extends AnyFunction>(name: string, fn: F): F =>
  new Proxy(fn, {
    apply(target, thisArg, args) {
      // eslint-disable-next-line no-console
      console.count(`[count] ${name}`)
      return Reflect.apply(target, thisArg, args)
    },
  })

const methodName = (target: object, key: string | symbol) => {
  // `target` is the class for static methods, its prototype otherwise
  const owner = typeof target === 'function' ? target : target.constructor
  return `${owner.name}.${String(key)}`
}

/**
 * Log how many times a method or function is called with `console.count`.
 * Labels start with `[count]`, so they can be filtered in the console.
 * Only works when `__DEV__` is set, otherwise the target is left untouched.
 *
 * TypeScript has no `@` syntax for standalone functions, wrap them instead.
 *
 * @param name Defaults to `Class.method`, or the name of the function.
 *
 * @example
 * class Foo {
 *   @count()
 *   bar() {}
 * }
 *
 * const baz = count('baz')(() => {})
 */
export const count = (name?: string) => {
  function decorate<F extends AnyFunction>(fn: F): F
  function decorate<F extends AnyFunction>(
    target: object,
    key: string | symbol,
    descriptor: TypedPropertyDescriptor<F>
  ): void
  function decorate(
    target: object,
    key?: string | symbol,
    descriptor?: TypedPropertyDescriptor<AnyFunction>
  ): AnyFunction | void {
    if (key === undefined || !descriptor) {
      const fn = target as AnyFunction
      return __DEV__ ? withCount(name ?? (fn.name || 'anonymous'), fn) : fn
    }

    if (__DEV__ && descriptor.value)
      descriptor.value = withCount(
        name ?? methodName(target, key),
        descriptor.value
      )
  }

  return decorate
}
