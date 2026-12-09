/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

export const FILTERED = '[Filtered]'

/**
 * A rule runs on the payload serialized as JSON, so it sees every string,
 * key and nested value. Text inside a string value is JSON-escaped (and may
 * be escaped more than once), so match quotes with `\\*"`.
 */
export interface ScrubRule {
  name: string
  pattern: RegExp
  replacement: string
}

/**
 * Every rule applied to monitoring payloads before they leave the extension.
 * Add a rule here for each new kind of sensitive data.
 */
export const scrubRules: ScrubRule[] = [
  {
    name: 'AWS credentials',
    pattern:
      /((?:accessKeyId|secretAccessKey|sessionToken)\\*"\s*:\s*\\*")[^"\\]*/g,
    replacement: `$1${FILTERED}`,
  },
]

/**
 * Applies `rules` in order. If a rule leaves invalid JSON the payload is
 * dropped (`null`): never send what could not be scrubbed.
 */
export const makeScrubber =
  (rules: ScrubRule[]) =>
  <T>(payload: T): T | null => {
    const json = rules.reduce(
      (text, rule) => text.replace(rule.pattern, rule.replacement),
      JSON.stringify(payload)
    )
    try {
      return JSON.parse(json)
    } catch {
      return null
    }
  }

export const scrub = makeScrubber(scrubRules)
