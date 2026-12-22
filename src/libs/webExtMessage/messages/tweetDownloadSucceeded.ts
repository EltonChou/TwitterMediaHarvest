/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { WebExtAction } from './base'

/**
 * Broadcast to content scripts when every browser download of a tweet
 * finished. Unlike the download reply, which only means the files were
 * dispatched, this means they are saved.
 */
export type TweetDownloadSucceededNotice = {
  isResponse: true
  action: WebExtAction.TweetDownloadSucceeded
  payload: { tweetId: string }
}

export const makeTweetDownloadSucceededNotice = (
  tweetId: string
): TweetDownloadSucceededNotice => ({
  isResponse: true,
  action: WebExtAction.TweetDownloadSucceeded,
  payload: { tweetId },
})

export const isTweetDownloadSucceededNotice = (
  value: unknown
): value is TweetDownloadSucceededNotice =>
  typeof value === 'object' &&
  value !== null &&
  'action' in value &&
  value.action === WebExtAction.TweetDownloadSucceeded &&
  'payload' in value &&
  typeof value.payload === 'object' &&
  value.payload !== null &&
  'tweetId' in value.payload &&
  typeof value.payload.tweetId === 'string'
