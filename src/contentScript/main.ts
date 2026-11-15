/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { Factory } from '#domain/factories/base'
import { FeatureSettingsRepository } from '#infra/repositories/featureSettings'
import { LocalExtensionStorageProxy } from '#infra/storageProxy'
import { contentScriptBus } from '#libs/contentScriptBus'
import { topicLogger } from '#libs/loggers'
import {
  CheckDownloadHistoryMessage,
  DownloadTweetMediaMessage,
  MessagePortName,
  getPortManager,
} from '#libs/webExtMessage'
import {
  CaptureResponseMessage,
  ResponseType,
} from '#libs/webExtMessage/messages/captureResponse'
import { RequestTransactionIdMessage } from '#libs/webExtMessage/messages/requestTransactionId'
import type { FeatureSettings } from '#schema'
import { isSuccessResult } from '#utils/result'
import {
  TweetDeckBetaKeyboardMonitor,
  TwitterKeyboardMonitor,
} from './KeyboardMonitor'
import './main.sass'
import TweetDeckBetaObserver from './observers/TweetDeckBetaObserver'
import TwitterMediaObserver from './observers/TwitterMediaObserver'
import XMediaObserver from './observers/XMediaObserver'
import type { IHarvestObserver, ObserverOptions } from './observers/types'
import { initButtonListeners } from './utils/button'
import { isBetaTweetDeck, isTwitter, isX } from './utils/checker'

/**
 * Firefox-specific function to clone objects between privileged and unprivileged contexts
 *
 * @platform Firefox
 * @browser Firefox
 * @see {@link https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Sharing_objects_with_page_scripts#cloneinto | Firefox docs}
 */
declare function cloneInto<T>(
  object: T,
  targetScope: object,
  options?: { cloneFunctions?: boolean; wrapReflectors?: boolean }
): T

export const featureSettingsRepo = new FeatureSettingsRepository(
  new LocalExtensionStorageProxy()
)

const useObserver = (observerOptions: ObserverOptions): IHarvestObserver => {
  if (isX()) return new XMediaObserver(observerOptions)
  if (isTwitter()) return new TwitterMediaObserver(observerOptions)
  if (isBetaTweetDeck()) return new TweetDeckBetaObserver(observerOptions)
  return new TwitterMediaObserver(observerOptions)
}

const useKeboardMonitor = () => {
  if (isTwitter()) return new TwitterKeyboardMonitor()
  if (isBetaTweetDeck()) return new TweetDeckBetaKeyboardMonitor()
  return new TwitterKeyboardMonitor()
}

const monitorKeyboardByFlag = (() => {
  let hasMonitored = false
  return (flag: boolean) => {
    if (!flag || hasMonitored) return
    const kbMonitor = useKeboardMonitor()
    if (!kbMonitor) return
    hasMonitored = true
    window.addEventListener('keyup', e => kbMonitor.handleKeyUp(e))
    window.addEventListener('keydown', e => kbMonitor.handleKeyDown(e))
  }
})()

const featureToObserverOptions: Factory<FeatureSettings, ObserverOptions> = ({
  autoRevealNsfw,
}) => ({
  autoRevealNsfw: autoRevealNsfw,
})

featureSettingsRepo.get().then(feature => {
  monitorKeyboardByFlag(feature.keyboardShortcut)
  const observer = useObserver(featureToObserverOptions(feature))
  if (!observer) return

  window.addEventListener(
    'focus',
    (() => {
      let hasFocused = false
      return () => {
        monitorKeyboardByFlag(feature.keyboardShortcut)
        observer.initialize()
        if (!hasFocused) {
          observer.observe()
          hasFocused = true
        }
      }
    })()
  )

  observer.observe()
  return feature
})

type ResponseTypeCriteria = {
  type: ResponseType
  endpoint: string
}

const responseTypeCriterias: ResponseTypeCriteria[] = [
  { type: ResponseType.TweetDetail, endpoint: 'TweetDetail' },
  { type: ResponseType.TweetResultByRestId, endpoint: 'TweetResultByRestId' },
  { type: ResponseType.UserTweets, endpoint: 'UserTweets' },
  { type: ResponseType.UserMedia, endpoint: 'UserMedia' },
  { type: ResponseType.HomeTimeline, endpoint: 'HomeTimeline' },
  { type: ResponseType.HomeLatestTimeline, endpoint: 'HomeLatestTimeline' },
  { type: ResponseType.UserArticlesTweets, endpoint: 'UserArticlesTweets' },
  { type: ResponseType.UserTweetsAndReplies, endpoint: 'UserTweetsAndReplies' },
  { type: ResponseType.UserHighlightsTweets, endpoint: 'UserHighlightsTweets' },
  { type: ResponseType.Bookmarks, endpoint: 'Bookmarks' },
  { type: ResponseType.Likes, endpoint: 'Likes' },
  {
    type: ResponseType.CommunitiesExploreTimeline,
    endpoint: 'CommunitiesExploreTimeline',
  },
  {
    type: ResponseType.ListLatestTweetsTimeline,
    endpoint: 'ListLatestTweetsTimeline',
  },
  {
    type: ResponseType.SearchTimeline,
    endpoint: 'SearchTimeline',
  },
  {
    type: ResponseType.UserOriginalsTimeline,
    endpoint: 'UserOriginalsTimeline',
  },
  {
    type: ResponseType.SearchByRawQuery,
    endpoint: 'SearchByRawQuery',
  },
  {
    type: ResponseType.UserRepliesTimeline,
    endpoint: 'UserRepliesTimeline',
  },
  {
    type: ResponseType.UserRepostsTimeline,
    endpoint: 'UserRepostsTimeline',
  },
  {
    type: ResponseType.UserVideoTimeline,
    endpoint: 'UserVideoTimeline',
  },
  { type: ResponseType.UserPhotoTimeline, endpoint: 'UserPhotoTimeline' },
  { type: ResponseType.LikesQuery, endpoint: 'likesQuery' },
  { type: ResponseType.BookmarkTimeline, endpoint: 'BookmarkTimeline' },
  {
    type: ResponseType.TweetNotificationsQuery,
    endpoint: 'tweetNotificationsQuery',
  },
  { type: ResponseType.ListTimeline, endpoint: 'ListTimeline' },
  {
    type: ResponseType.NotificationsDeviceFollow,
    endpoint: 'device_follow.json',
  },
]

const detectResponseTypeByEndpoint = (path: string): ResponseType => {
  for (const { type, endpoint } of responseTypeCriterias) {
    if (path.endsWith(endpoint)) return type
  }

  return ResponseType.Unknown
}

const portManager = getPortManager()

initButtonListeners()

const responseLogger = topicLogger('response')
document.addEventListener('mh:media-response', e => {
  const { path, body } = e.detail
  const type = detectResponseTypeByEndpoint(path)

  if (__DEV__) {
    if (type === ResponseType.Unknown)
      responseLogger.warn(`Unknown response type for ${path}`)
    else responseLogger.debug(`Received ${type} response ${path}`)
  }

  portManager.postMessage(
    MessagePortName.ContentScript,
    new CaptureResponseMessage({ type, body })
  )
})

document.addEventListener(
  'mh:tx-id:response',
  function responseTxId(ev: CustomEvent<MediaHarvest.TxIdResponseDetail>) {
    const { path, method, value } = ev.detail
    const txMessage = new RequestTransactionIdMessage({ path, method })
    portManager.postMessage(
      MessagePortName.ContentScript,
      txMessage.makeResponse(true, { transactionId: value })
    )
  }
)

const portLogger = topicLogger('port')
const handlePortMessage = (msg: unknown) => {
  if (__DEV__) portLogger.debug('received message', msg)

  if (DownloadTweetMediaMessage.isResponse(msg)) {
    const tweetId = msg.status === 'ok' ? msg.payload.tweetId : msg.tweetId
    if (typeof tweetId !== 'string') return

    const event = new CustomEvent(
      msg.status === 'ok'
        ? 'mh:download:has-downloaded'
        : 'mh:download:is-failed',
      { detail: { tweetId } }
    )
    if (__DEV__) portLogger.debug(`dispatching ${event.type}`, { tweetId })
    contentScriptBus.dispatchEvent(event)
    return
  }

  if (CheckDownloadHistoryMessage.isResponse(msg)) {
    if (msg.status !== 'ok' || !msg.payload.isExist) return

    const tweetId = msg.payload.tweetId
    const event = new CustomEvent('mh:download:has-downloaded', {
      detail: { tweetId },
    })
    if (__DEV__)
      portLogger.debug(`dispatching ${event.type}`, {
        tweetId,
      })
    contentScriptBus.dispatchEvent(event)
    return
  }

  const txIdRequestResult = RequestTransactionIdMessage.validate(msg)
  if (isSuccessResult(txIdRequestResult)) {
    const { method, path } = txIdRequestResult.value.payload
    document.dispatchEvent(
      new CustomEvent<MediaHarvest.TxIdRequestDetail>('mh:tx-id:request', {
        detail: makePageScriptSharedObject({
          method,
          path,
        }),
      })
    )
  }
}

portManager.addMessageListener(MessagePortName.ContentScript, handlePortMessage)

/**
 * Creates a shared object that can be accessed by page scripts
 *
 * @see {@link https://stackoverflow.com/questions/18744224/triggering-a-custom-event-with-attributes-from-a-firefox-extension | Stackoverflow thread}
 * @see {@link https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Sharing_objects_with_page_scripts#cloneinto | Firefox docs}
 */
function makePageScriptSharedObject<T>(
  object: T,
  options?: { cloneFunctions?: boolean; wrapReflectors?: boolean }
): T {
  if (__FIREFOX__) {
    return cloneInto(object, window, options)
  }

  return object
}
