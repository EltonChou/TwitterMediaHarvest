// SPDX-License-Identifier: MPL-2.0
/**
 * Stub the global `caches` (CacheStorage), which Jest's node environment
 * lacks. Returns a function that restores the previous value; call it in
 * `afterEach` so the stub doesn't leak into later tests.
 */
export const stubCacheStorage = (stub: Partial<CacheStorage>) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'caches')
  Object.defineProperty(globalThis, 'caches', {
    value: stub,
    configurable: true,
  })

  return () => {
    if (original) Object.defineProperty(globalThis, 'caches', original)
    else Reflect.deleteProperty(globalThis, 'caches')
  }
}
