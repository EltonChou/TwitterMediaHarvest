/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { IDownloadHistoryRepository } from '#domain/repositories/downloadHistory'
import type { AsyncUseCase } from '#domain/useCases/base'
import { topicLogger } from '#libs/loggers'
import { metrics } from '@sentry/browser'

type CheckMediaTweetHasBeenDownloadedCommand = {
  tweetId: string
}

/**
 * Invoked for every rendered tweet, so the invocation metric is sampled to
 * stay within the Sentry metrics quota. Each sample counts `1 / rate`,
 * keeping `sum(value)` an estimate of the true total.
 */
const INVOKED_METRIC_SAMPLE_RATE = 0.01

export type InfraProvider = {
  downloadHistoryRepo: IDownloadHistoryRepository
}

const logger = topicLogger('usecase')

/**
 * This use case was used to check the media tweet has been downloaded or not,
 * even if there are some errors occured, it is okay to return false.
 */
export class CheckMediaTweetHasBeenDownloaded implements AsyncUseCase<
  CheckMediaTweetHasBeenDownloadedCommand,
  boolean
> {
  constructor(readonly infra: InfraProvider) {}

  async process(
    command: CheckMediaTweetHasBeenDownloadedCommand
  ): Promise<boolean> {
    if (__METRICS__ && Math.random() < INVOKED_METRIC_SAMPLE_RATE)
      metrics.count(
        'useCase.checkMediaTweetHasBeenDownloaded.invoked',
        1 / INVOKED_METRIC_SAMPLE_RATE
      )

    const { value: hasBeenDownloaded, error } =
      await this.infra.downloadHistoryRepo.hasTweetId(command.tweetId)

    if (error) {
      logger.error(error)
      return false
    }
    return hasBeenDownloaded
  }
}
