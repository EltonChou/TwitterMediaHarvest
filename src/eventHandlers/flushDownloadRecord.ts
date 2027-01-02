// SPDX-License-Identifier: MPL-2.0
import type { DomainEventHandler } from '#domain/eventPublisher'
import type { IBufferedDownloadRecordRepository } from '#domain/repositories/downloadRecord'
import { topicLogger } from '#libs/loggers'

const logger = topicLogger('flushDownloadRecord')

/**
 * Persists the record buffered when the download started. A download that
 * already completed and cleaned its record has nothing left to flush.
 */
export const flushDownloadRecord =
  (
    downloadRecordRepo: Pick<IBufferedDownloadRecordRepository, 'flush'>
  ): DomainEventHandler<BrowserDownloadDispatchedEvent> =>
  async event => {
    const error = await downloadRecordRepo.flush(event.downloadId)
    if (error) logger.error(error)
  }
