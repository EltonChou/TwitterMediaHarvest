/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { IDownloadRecordRepository } from '#domain/repositories/downloadRecord'
import type { DownloadConfig } from '#domain/valueObjects/downloadConfig'
import { DownloadRecord } from '#domain/valueObjects/downloadRecord'
import type { DownloadTarget } from '#domain/valueObjects/downloadTarget'
import type { TweetInfo } from '#domain/valueObjects/tweetInfo'
import type { AsyncUseCase } from './base'

export type DownloadMediaFileCommand = {
  target: DownloadTarget | DownloadConfig
  /**
   * Saves the config of a started download as soon as its id is known, before
   * the download can complete. Downloaders without download ids skip it.
   * TODO: make it required once the aria2 downloader reports download ids.
   */
  recordConfig?: (
    downloadId: number,
    config: DownloadConfig
  ) => Promise<unknown>
}

export interface DownloadMediaFileUseCase
  extends AsyncUseCase<DownloadMediaFileCommand, void>, DomainEventSource {
  isOk: boolean
}

type BuilderParams = {
  targetTweet: TweetInfo
  shouldPrompt: boolean
}

export type DownloadMediaFileUseCaseBuilder = (
  params: BuilderParams
) => DownloadMediaFileUseCase

export const recordDownloadConfig =
  (
    downloadRecordRepo: IDownloadRecordRepository,
    tweetInfo: TweetInfo
  ): NonNullable<DownloadMediaFileCommand['recordConfig']> =>
  (downloadId, downloadConfig) =>
    downloadRecordRepo.save(
      new DownloadRecord({
        downloadId,
        tweetInfo,
        downloadConfig,
        recordedAt: new Date(),
      })
    )
