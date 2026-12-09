/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { ITwitterTokenRepository } from '#domain/repositories/twitterToken'
import { TwitterToken } from '#domain/valueObjects/twitterToken'
import { cookies } from 'webextension-polyfill'

const X_URL = 'https://x.com'
const X_DOMAIN = 'x.com'

export class XTokenRepo implements ITwitterTokenRepository {
  /**
   * Reads an x.com cookie as a token.
   *
   * - **Chromium**: `cookies.get` with `url` and `name`.
   * - **Firefox**: `cookies.getAll` with `firstPartyDomain: null`, see
   *   {@link getFirefoxCookie}.
   *
   * @see https://developer.chrome.com/docs/extensions/reference/api/cookies#method-get
   * @see https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/cookies/get
   */
  async getByName(name: string): Promise<TwitterToken | undefined> {
    const cookie = __FIREFOX__
      ? await getFirefoxCookie(name)
      : await cookies.get({ url: X_URL, name: name })

    return cookie
      ? new TwitterToken({ name: cookie.name, value: cookie.value })
      : undefined
  }

  async getCsrfToken(): Promise<TwitterToken | undefined> {
    return this.getByName('ct0')
  }

  async getGuestToken(): Promise<TwitterToken | undefined> {
    return this.getByName('gt')
  }
}

/**
 * **Firefox only.** Reads an x.com cookie whether First-Party Isolation (FPI)
 * is on or off, without the `privacy` permission needed to read the setting.
 *
 * - FPI on: `cookies.get` without `firstPartyDomain` rejects
 *   (MEDIA-HARVEST-27K). Cookies carry the URL-bar domain, here `x.com`.
 * - FPI off: cookies carry an empty `firstPartyDomain`, so passing `'x.com'`
 *   would match nothing.
 * - `null` matches both, but only `getAll` accepts it; `get` takes a string.
 * - Isolated x.com may also be embedded in other sites (e.g. tweet embeds),
 *   so the cookie isolated under `x.com` is preferred.
 * - Top-level cookies are in unpartitioned storage, which `getAll` reads
 *   when `partitionKey` is omitted (Total Cookie Protection unaffected).
 *
 * Chromium's cookies API has no `firstPartyDomain`, hence the `__FIREFOX__`
 * branch.
 *
 * @see https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/cookies/getAll
 * @see https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/cookies#first-party_isolation
 * @see https://developer.chrome.com/docs/extensions/reference/api/cookies#type-CookieDetails
 */
const getFirefoxCookie = async (name: string) => {
  const found = await cookies.getAll({
    url: X_URL,
    name: name,
    firstPartyDomain: null,
  })
  return found.find(cookie => cookie.firstPartyDomain === X_DOMAIN) ?? found[0]
}
