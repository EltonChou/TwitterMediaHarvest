/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/**
 * Keeps a `rate` (0–1) share of the events whose exception chain has a
 * `"<type>: <value>"` matching `pattern`. Don't use the `g` flag: `test()`
 * on a global regex keeps state between calls.
 */
export interface SamplingRule {
  name: string
  pattern: RegExp
  rate: number
}

/**
 * Noisy errors we can't act on but still want a trend of. The first matching
 * rule wins; unmatched events are always kept.
 */
export const samplingRules: SamplingRule[] = [
  {
    // Browser-internal CacheStorage failures; caching is best-effort.
    name: 'CacheStorage internal failure',
    pattern:
      /Failed to execute '\w+' on 'Cache(?:Storage)?': (?:Unexpected internal error|Cache\.put\(\) was aborted)/,
    rate: 0.1,
  },
  {
    // Chromium can't load the notification icon, so the notification isn't
    // shown; downloads are unaffected (MEDIA-HARVEST-2AA).
    name: 'Notification icon load failure',
    pattern: /Unable to download all specified images/,
    rate: 0.1,
  },
]

interface SampledEvent {
  exception?: { values?: { type?: string; value?: string }[] }
}

export const makeSampler =
  (rules: SamplingRule[], random: () => number = Math.random) =>
  <T extends SampledEvent>(event: T): T | null => {
    const texts = (event.exception?.values ?? []).map(
      ({ type, value }) => `${type}: ${value}`
    )
    const rule = rules.find(({ pattern }) =>
      texts.some(text => pattern.test(text))
    )
    return !rule || random() < rule.rate ? event : null
  }

export const sample = makeSampler(samplingRules)
