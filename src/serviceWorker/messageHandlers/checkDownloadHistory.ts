/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import {
  type CheckDownloadHistoryMessage,
  DownloadHistoryCheckedMessage,
} from '#libs/webExtMessage'
import {
  CheckMediaTweetHasBeenDownloaded,
  type InfraProvider,
} from '../../applicationUseCases/checkMediaTweetHasBeenDownloaded'
import type { RouteHandler } from '../messageRouter'

/** Broadcasts the result, so every tab showing the tweet can update. */
const checkDownloadHistoryHandler = (
  infraProvider: InfraProvider
): RouteHandler<CheckDownloadHistoryMessage> => {
  const checkMediaTweetHasBeenDownloaded = new CheckMediaTweetHasBeenDownloaded(
    infraProvider
  )

  return async ({ payload: { tweetId } }, { broadcast }) => {
    const isExist = await checkMediaTweetHasBeenDownloaded.process({ tweetId })
    broadcast(DownloadHistoryCheckedMessage.make({ tweetId, isExist }))
  }
}

export default checkDownloadHistoryHandler
