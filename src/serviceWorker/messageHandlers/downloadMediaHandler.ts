/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { TweetInfo } from '#domain/valueObjects/tweetInfo'
import {
  type DownloadMediaMessage,
  TweetDownloadAcceptedMessage,
  TweetDownloadFailedMessage,
} from '#libs/webExtMessage'
import { ensureError } from '#utils/error'
import {
  DownloadTweetMedia,
  type InfraProvider,
} from '../../applicationUseCases/downloadTweetMedia'
import type { RouteHandler } from '../messageRouter'

/**
 * Broadcasts whether the tweet's files were dispatched, so every tab showing
 * the tweet can update. A failure is always broadcast, even when the
 * download throws, so the requesting button never waits for nothing.
 */
const downloadMessageHandler = (
  infraProvider: InfraProvider
): RouteHandler<DownloadMediaMessage> => {
  const downloadTweetMedia = new DownloadTweetMedia(infraProvider)

  return async ({ payload }, { broadcast }) => {
    const { tweetId } = payload
    try {
      const isOk = await downloadTweetMedia.process({
        tweetInfo: new TweetInfo(payload),
      })
      broadcast(
        isOk
          ? TweetDownloadAcceptedMessage.make({ tweetId })
          : TweetDownloadFailedMessage.make({
              tweetId,
              reason: 'Failed to complete download task.',
            })
      )
    } catch (error) {
      broadcast(
        TweetDownloadFailedMessage.make({
          tweetId,
          reason: ensureError(error).message,
        })
      )
      throw error
    }
  }
}

export default downloadMessageHandler
