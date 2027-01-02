// SPDX-License-Identifier: MPL-2.0
import {
  getError,
  getValue,
  isErrorResult,
  isSuccessResult,
  reduceToErrors,
  reduceToSuccesses,
  toErrorResult,
  toSuccessResult,
} from './result'

describe('result util', () => {
  const resultError = new Error('error result')
  const errorResult: Result<boolean> = Object.freeze({
    error: resultError,
    value: undefined,
  })

  const successResult: Result<boolean> = Object.freeze({
    error: undefined,
    value: true,
  })

  it('can make error result', () =>
    expect(toErrorResult(resultError)).toStrictEqual(errorResult))

  it('can make success result', () =>
    expect(toSuccessResult(true)).toStrictEqual(successResult))

  it('can check error result', () => {
    expect(isErrorResult(errorResult)).toBeTrue()
    expect(isSuccessResult(errorResult)).toBeFalse()
  })

  it('can check success result', () => {
    expect(isSuccessResult(successResult)).toBeTrue()
    expect(isErrorResult(successResult)).toBeFalse()
  })

  it('can reduce results to success values', () =>
    expect(
      reduceToSuccesses([
        errorResult,
        errorResult,
        successResult,
        successResult,
        successResult,
      ])
    ).toStrictEqual([true, true, true]))

  it('can reduce results to error values', () =>
    expect(
      reduceToErrors([
        errorResult,
        errorResult,
        successResult,
        successResult,
        successResult,
      ])
    ).toStrictEqual([resultError, resultError]))

  it('can retrieve success value from result', () =>
    expect(getValue(successResult)).toBe(true))

  it('can retrieve error value from result', () =>
    expect(getError(errorResult)).toBe(resultError))
})
