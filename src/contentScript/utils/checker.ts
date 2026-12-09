/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { elementExists } from 'select-dom'

/**
 * @deprecated only observer use this function, it should sit beside observer
 */
export const isStreamLoaded = () => {
  if (isX()) return elementExists('section ul:has(article)')

  // For legacy anonymous mode
  if (isAnonymousMode()) {
    return elementExists('meta[content="Profile posts"] article')
  }

  return elementExists('[role="region"]') && elementExists('article')
}

const getHost = (): string => window.location.host

/**
 * Check current page is in tweetdeck or not.
 * @returns {boolean}
 */
export const isTweetDeck = (): boolean => getHost() === 'tweetdeck.twitter.com'

/**
 * Check current page is in twitter or not.
 * @returns {boolean}
 */
export const isTwitter = (): boolean => {
  const host = getHost()
  return host === 'x.com' || host === 'mobile.x.com'
}

/** Check current front end is X (twitter's heritage has gone) */
export const isX = (): boolean => {
  return isTwitter() && !elementExists('#react-root')
}

const ComposeTweetRegEx = /\/compose\/tweet\/?.*/
const IntentTweetRegEx = /\/intent\/tweet\/?.*/
const TweetListRegEx = /\/i\/lists\/add_member/
const RetweetsListRegEx = /\/\d+\/retweets$/
const LikesListRegEx = /\/\d+\/likes$/
const TweetStatusRegEx = /\/.*\/status\/\d+/

/**
 * Check user is composing tweet or not
 * @returns {boolean}
 */
export const isComposingTweet = (): boolean =>
  ComposeTweetRegEx.test(window.location.pathname) ||
  IntentTweetRegEx.test(window.location.pathname)

export const isFunctionablePath = (): boolean =>
  !(
    TweetListRegEx.test(window.location.pathname) ||
    RetweetsListRegEx.test(window.location.pathname) ||
    LikesListRegEx.test(window.location.pathname) ||
    isComposingTweet()
  )

export const isInTweetStatus = (): boolean =>
  TweetStatusRegEx.test(window.location.pathname)

export const isBetaTweetDeck = (): boolean =>
  isTweetDeck() && elementExists('#react-root')

export const isAnonymousMode = (): boolean =>
  elementExists('article meta') ||
  elementExists('a[data-interaction="mobile-top-bar-log-in"]')

export const isBusinessRelatedTweet = (ele: HTMLElement): boolean =>
  elementExists('[data-testid="placementTracking"]', ele) ||
  Boolean(ele.closest('[data-testid="placementTracking"]'))

export const isDefined = (...parms: unknown[]): boolean =>
  parms.every(v => v !== undefined)
