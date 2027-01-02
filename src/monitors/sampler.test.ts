// SPDX-License-Identifier: MPL-2.0
import { type SamplingRule, makeSampler, samplingRules } from './sampler'

const makeEvent = (...values: string[]) => ({
  exception: { values: values.map(value => ({ type: 'Error', value })) },
})

describe('makeSampler', () => {
  const rules: SamplingRule[] = [
    { name: 'noisy', pattern: /noisy/, rate: 0.1 },
    { name: 'muted', pattern: /muted/, rate: 0 },
  ]

  it.each([
    {
      name: 'keeps an event no rule matches',
      value: 'other',
      roll: 0.99,
      kept: true,
    },
    {
      name: 'keeps a matched event under its rate',
      value: 'noisy',
      roll: 0.05,
      kept: true,
    },
    {
      name: 'drops a matched event over its rate',
      value: 'noisy',
      roll: 0.5,
      kept: false,
    },
    {
      name: 'drops every event at rate 0',
      value: 'muted',
      roll: 0,
      kept: false,
    },
  ])('$name', ({ value, roll, kept }) => {
    const event = makeEvent(value)
    expect(makeSampler(rules, () => roll)(event)).toBe(kept ? event : null)
  })

  it('matches a chained exception, not only the top one', () => {
    const event = makeEvent('Failed to cache some tweet response', 'noisy')
    expect(makeSampler(rules, () => 0.5)(event)).toBeNull()
  })

  it('keeps an event without exceptions', () => {
    const event = { message: 'noisy', exception: undefined }
    expect(makeSampler(rules, () => 0.5)(event)).toBe(event)
  })
})

describe('sampling rules', () => {
  // Roll above any rate under 1, so a matched event is always dropped.
  const sample = makeSampler(samplingRules, () => 0.999)

  it.each([
    "UnknownError: Failed to execute 'open' on 'CacheStorage': Unexpected internal error.",
    "UnknownError: Failed to execute 'put' on 'Cache': Unexpected internal error.",
    "UnknownError: Failed to execute 'match' on 'Cache': Unexpected internal error.",
    "AbortError: Failed to execute 'put' on 'Cache': Cache.put() was aborted",
    'Error: Unable to download all specified images.',
  ])('should sample %s', value => {
    expect(sample(makeEvent(value))).toBeNull()
  })

  it("should keep 'Entry already exists.'", () => {
    const event = makeEvent(
      "Failed to execute 'put' on 'Cache': Entry already exists."
    )
    expect(sample(event)).toBe(event)
  })
})
