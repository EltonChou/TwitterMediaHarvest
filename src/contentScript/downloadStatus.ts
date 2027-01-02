// SPDX-License-Identifier: MPL-2.0
import { contentScriptBus } from '#libs/contentScriptBus'
import { topicLogger } from '#libs/loggers'
import {
  DownloadHistoryCheckedMessage,
  MessagePortName,
  TweetDownloadAcceptedMessage,
  TweetDownloadFailedMessage,
  TweetDownloadSucceededMessage,
  getPortManager,
} from '#libs/webExtMessage'
import { initButtonListeners } from './utils/button'

initButtonListeners()

const portLogger = topicLogger('port')

const dispatchDownloadEvent = (
  type: keyof MediaHarvest.ContentScriptEventMap,
  tweetId: string
) => {
  if (__DEV__) portLogger.debug(`dispatching ${type}`, { tweetId })
  contentScriptBus.dispatchEvent(new CustomEvent(type, { detail: { tweetId } }))
}

getPortManager()
  .on(
    MessagePortName.ContentScript,
    TweetDownloadAcceptedMessage,
    ({ payload }) =>
      dispatchDownloadEvent('mh:download:is-accepted', payload.tweetId)
  )
  .on(
    MessagePortName.ContentScript,
    TweetDownloadFailedMessage,
    ({ payload }) =>
      dispatchDownloadEvent('mh:download:is-failed', payload.tweetId)
  )
  .on(
    MessagePortName.ContentScript,
    TweetDownloadSucceededMessage,
    ({ payload }) =>
      dispatchDownloadEvent('mh:download:is-succeeded', payload.tweetId)
  )
  .on(
    MessagePortName.ContentScript,
    DownloadHistoryCheckedMessage,
    ({ payload }) => {
      if (payload.isExist)
        dispatchDownloadEvent('mh:download:has-downloaded', payload.tweetId)
    }
  )
