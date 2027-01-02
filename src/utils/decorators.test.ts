// SPDX-License-Identifier: MPL-2.0
import { count } from './decorators'
import { setChromium } from './test/global'

const setDev = (value: boolean) => Object.assign(global, { __DEV__: value })

// `__DEV__` is read when decorating, so targets are created inside each test
const makeTargets = () => {
  class Calculator {
    constructor(private readonly base: number) {}

    @count('add')
    namedMethod(value: number) {
      return this.base + value
    }

    @count()
    method(value: number) {
      return this.base + value
    }

    @count()
    static staticMethod(value: number) {
      return value * 2
    }
  }

  function negate(value: number) {
    return -value
  }

  return {
    namedMethod: () => new Calculator(1).namedMethod(2),
    method: () => new Calculator(1).method(2),
    staticMethod: () => Calculator.staticMethod(2),
    namedFunction: () => count('neg')(negate)(2),
    function: () => count()(negate)(2),
    anonymousFunction: () => count()((value: number) => -value)(2),
  }
}

describe('count decorator', () => {
  afterEach(() => setChromium())

  const cases = [
    { target: 'namedMethod', label: 'add', expected: 3 },
    { target: 'method', label: 'Calculator.method', expected: 3 },
    { target: 'staticMethod', label: 'Calculator.staticMethod', expected: 4 },
    { target: 'namedFunction', label: 'neg', expected: -2 },
    { target: 'function', label: 'negate', expected: -2 },
    { target: 'anonymousFunction', label: 'anonymous', expected: -2 },
  ] as const

  it.each(cases)(
    'counts every call of $target as "[count] $label" in development',
    ({ target, label, expected }) => {
      setDev(true)
      const countSpy = jest.spyOn(console, 'count').mockImplementation()
      const call = makeTargets()[target]

      expect(call()).toBe(expected)
      expect(call()).toBe(expected)

      expect(countSpy.mock.calls).toEqual([
        [`[count] ${label}`],
        [`[count] ${label}`],
      ])
    }
  )

  it.each(cases)(
    'does not count $target outside development',
    ({ target, expected }) => {
      setDev(false)
      const countSpy = jest.spyOn(console, 'count').mockImplementation()

      expect(makeTargets()[target]()).toBe(expected)

      expect(countSpy).not.toHaveBeenCalled()
    }
  )

  it('returns the original function outside development', () => {
    setDev(false)
    const fn = () => 1

    expect(count()(fn)).toBe(fn)
  })
})
