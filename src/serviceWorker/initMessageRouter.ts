/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { getEventPublisher } from '#infra/eventPublisher'
import { Aria2DownloadMediaFile } from '#infra/useCases/aria2DownloadMediaFile'
import { BrowserDownloadMediaFile } from '#infra/useCases/browserDownloadMediaFile'
import { WebExtAction } from '#libs/webExtMessage'
import { MessagePortName } from '#libs/webExtMessage/port'
import {
  downloadHistoryRepo,
  downloadRecordRepo,
  downloadSettingsRepo,
  featureSettingsRepo,
  filenameSettingsRepo,
  nativeFetchTweetSolution,
  tweetResponseCache,
  xTransactionIdCache,
} from '#provider'
import captureResponseHandler from './messageHandlers/captureResponse'
import checkDownloadHistoryHandler from './messageHandlers/checkDownloadHistory'
import downloadMessageHandler from './messageHandlers/downloadMediaHandler'
import requestTransactionIdHandler from './messageHandlers/requestTransactionId'
import { type MessageRouter } from './messageRouter'

const broadcastToContentScript = { broadcast: MessagePortName.ContentScript }

const eventPublisher = getEventPublisher()

export const initMessageRouter = (router: MessageRouter): MessageRouter =>
  router
    .route(
      WebExtAction.DownloadMedia,
      downloadMessageHandler({
        eventPublisher,
        downloadHistoryRepo,
        downloadRecordRepo,
        downloadSettingsRepo,
        filenameSettingRepo: filenameSettingsRepo,
        featureSettingsRepo,
        downloaderBuilder: {
          aria2: params => new Aria2DownloadMediaFile(params.targetTweet),
          browser: params =>
            new BrowserDownloadMediaFile(
              params.targetTweet,
              params.shouldPrompt
            ),
        },
        tweetCacheRepo: tweetResponseCache,
        solutionProvider: () => nativeFetchTweetSolution,
      }),
      broadcastToContentScript
    )
    .route(
      WebExtAction.CheckDownloadHistory,
      checkDownloadHistoryHandler({ downloadHistoryRepo }),
      broadcastToContentScript
    )
    .route(
      WebExtAction.CaptureResponse,
      captureResponseHandler({ tweetResponseCache })
    )
    .route(
      WebExtAction.RequestTransactionId,
      requestTransactionIdHandler({ xTransactionIdCache })
    )
