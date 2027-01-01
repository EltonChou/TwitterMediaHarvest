/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { DomainEventPublisher } from '#domain/eventPublisher'
import InterruptReason from '#enums/InterruptReason'
import {
  broadcastBrowserDownloadDispatchFailed,
  broadcastDownloadFailed,
  checkCompletedDownload,
  cleanDownloadRecord as cleanDownloadRecordHandler,
  cleanDownloadRecordOnReason,
  flushDownloadRecord,
  ignoreFilenameOverwritten,
  increaseUsageStatistics,
  initClient,
  notifyDownloadFailed,
  notifyFilenameIsOverwritten,
  notifyTweetApiError,
  openDiagnosticsPageInNewTab,
  openFailedTweetInNewTab,
  openTweetOfFailedDownloadInNewTab,
  publishDownloadFailed,
  retryFailedDownload,
  setMonitorUser,
  settleTweetDownloadAttempt,
  showClientInfoInConsole,
  showUpdateMessageInConsole,
  trackTweetDownloadAttempt,
  updateSolutionQuota,
  warnInsufficientNativeSolutionQuota,
} from '#eventHandlers'
import { countEvent } from '#eventHandlers/countEvent'
import { getNotifier } from '#infra/browserNotifier'
import { getEventPublisher } from '#infra/eventPublisher'
import { BrowserDownloadMediaFile } from '#infra/useCases/browserDownloadMediaFile'
import type { BroadcastToContentScripts } from '#libs/webExtMessage'
import { MessagePortName } from '#libs/webExtMessage/port'
import {
  clientRepo,
  downloadRecordRepo,
  downloadRepo,
  downloadSettingsRepo,
  nativeFetchTweetSolution,
  solutionQuotaRepo,
  tweetDownloadAttemptRepo,
  usageStatisticsRepo,
  warningSettingsRepo,
} from '#provider'
import { getVersion } from '#utils/runtime'
import { getPortRegistry } from './portRegistry'
import { metrics } from '@sentry/browser'
import { runtime } from 'webextension-polyfill'

const INTERRUPT_REASONS_TO_IGNORE = [InterruptReason.UserCanceled] as const

const initEventPublisher = (eventPublisher?: DomainEventPublisher) => {
  const publisher = eventPublisher ?? getEventPublisher()
  const notifier = getNotifier()
  const portRegistry = getPortRegistry()
  const broadcastToContentScripts: BroadcastToContentScripts = message =>
    portRegistry.broadcast(MessagePortName.ContentScript, message)

  const cleanDownloadRecord = cleanDownloadRecordHandler(downloadRecordRepo)
  const settleAttempt = settleTweetDownloadAttempt(
    tweetDownloadAttemptRepo,
    downloadRepo,
    broadcastToContentScripts
  )
  const increaseUsageStats = increaseUsageStatistics(
    usageStatisticsRepo,
    downloadRepo
  )
  const setUser = setMonitorUser(clientRepo)

  publisher
    .register('runtime:status:installed', [
      initClient(clientRepo, runtime.setUninstallURL),
      showClientInfoInConsole(clientRepo),
      setUser,
    ])
    .register('runtime:status:updated', [
      showUpdateMessageInConsole,
      showClientInfoInConsole(clientRepo),
      setUser,
      async () => await nativeFetchTweetSolution.clearCacheStorage(),
      async () =>
        await warningSettingsRepo.save({ ignoreFilenameOverwritten: false }),
    ])
    .register('download:status:dispatched:aria2', increaseUsageStats)
    .register('download:status:dispatched:browser', [
      flushDownloadRecord(downloadRecordRepo),
    ])
    .register('download:status:dispatched:tweet', [
      trackTweetDownloadAttempt(
        tweetDownloadAttemptRepo,
        downloadRepo,
        broadcastToContentScripts
      ),
    ])
    .register('download:status:completed', [
      checkCompletedDownload(downloadRepo, downloadRecordRepo),
      increaseUsageStats,
      cleanDownloadRecord,
      settleAttempt,
    ])
    .register('download:status:interrupted', [
      publishDownloadFailed(downloadRecordRepo, {
        ignoredReasons: INTERRUPT_REASONS_TO_IGNORE,
      }),
      cleanDownloadRecordOnReason(
        downloadRecordRepo,
        INTERRUPT_REASONS_TO_IGNORE
      ),
      settleAttempt,
    ])
    .register('download:status:failed', [
      notifyDownloadFailed(notifier),
      broadcastDownloadFailed(broadcastToContentScripts),
    ])
    .register('filename:overwritten', [
      notifyFilenameIsOverwritten(notifier, warningSettingsRepo),
    ])
    .register('api:twitter:failed', [notifyTweetApiError(notifier)])
    .register('parse:tweet:failed', [
      /** TODO: Notify user that tweet parsing is failed. */
    ])
    .register('notification:downloadFailed:self:closed', cleanDownloadRecord)
    .register('notification:downloadFailed:retryButton:clicked', [
      retryFailedDownload(
        downloadSettingsRepo,
        downloadRecordRepo,
        params =>
          new BrowserDownloadMediaFile(params.targetTweet, params.shouldPrompt)
      ),
      cleanDownloadRecord,
    ])
    .register('notification:downloadFailed:viewButton:clicked', [
      openTweetOfFailedDownloadInNewTab(downloadRecordRepo),
      cleanDownloadRecord,
    ])
    .register('notification:tweetFetchError:self:closed', [])
    .register(
      'notification:tweetFetchError:self:clicked',
      openFailedTweetInNewTab
    )
    .register(
      'notification:tweetFetchError:viewButton:clicked',
      openFailedTweetInNewTab
    )
    .register('client:synced', setUser)
    .register('download:status:dispatch-failed:browser', [
      broadcastBrowserDownloadDispatchFailed(broadcastToContentScripts),
    ])
    .register('tweetSolution:quota:insufficient', [
      warnInsufficientNativeSolutionQuota(solutionQuotaRepo, notifier),
    ])
    .register('tweetSolution:quota:changed', [
      updateSolutionQuota(solutionQuotaRepo),
    ])
    .register('notification:filenameOverwritten:diagnoseButton:clicked', [
      openDiagnosticsPageInNewTab,
    ])
    .register('notification:filenameOverwritten:ignoreButton:clicked', [
      ignoreFilenameOverwritten(warningSettingsRepo),
    ])
    .register('notification:filenameOverwritten:self:clicked', [
      openDiagnosticsPageInNewTab,
    ])

  if (__METRICS__) {
    publisher
      .register('runtime:status:installed', () =>
        metrics.count('extension.installed', 1, {
          attributes: { version: getVersion() },
        })
      )
      .register('runtime:status:updated', e =>
        metrics.count('extension.updated', 1, {
          attributes: {
            version: { to: e.currentVersion, from: e.previousVersion },
          },
        })
      )
      .register('filename:overwritten', countEvent())
      .register(
        'notification:filenameOverwritten:diagnoseButton:clicked',
        countEvent()
      )
      .register(
        'notification:filenameOverwritten:ignoreButton:clicked',
        countEvent()
      )
      .register('notification:filenameOverwritten:self:clicked', countEvent())
  }
}

export default initEventPublisher
