/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type {
  IBufferedDownloadRecordRepository,
  IDownloadRecordRepository,
} from '#domain/repositories/downloadRecord'
import type { DownloadRecord } from '#domain/valueObjects/downloadRecord'
import { topicLogger } from '#libs/loggers'
import { toSuccessResult } from '#utils/result'

const logger = topicLogger('bufferedDownloadRecord')

/**
 * ponytail: buffer lives in the service worker's memory; a worker restart
 * between dispatch and flush loses those records (flush runs right after
 * dispatch, so the window is tiny).
 */
export class BufferedDownloadRecordRepository implements IBufferedDownloadRecordRepository {
  readonly #buffer = new Map<number, DownloadRecord>()
  /** Tail of the storage writes, so they land in call order. */
  #queue: Promise<unknown> = Promise.resolve()

  constructor(readonly persisted: IDownloadRecordRepository) {}

  async getById(downloadItemId: number): AsyncResult<DownloadRecord> {
    const record = this.#buffer.get(downloadItemId)
    return record
      ? toSuccessResult(record)
      : this.persisted.getById(downloadItemId)
  }

  async save(downloadRecord: DownloadRecord): Promise<UnsafeTask> {
    const downloadId = downloadRecord.mapBy(props => props.downloadId)
    this.#buffer.set(downloadId, downloadRecord)
    if (__DEV__) logger.debug(`Buffer record (downloadId: ${downloadId})`)
  }

  /**
   * Memory is cleared at once, so a later `flush` has nothing to persist.
   * Callers ignore the result, so a storage failure is logged here.
   */
  removeById(downloadItemId: number): Promise<UnsafeTask> {
    const wasBuffered = this.#buffer.delete(downloadItemId)
    if (__DEV__)
      logger.debug(
        `Remove record (downloadId: ${downloadItemId}, buffered: ${wasBuffered})`
      )

    return this.enqueue(async () => {
      const error = await this.persisted.removeById(downloadItemId)
      if (error)
        logger.error(
          `Failed to remove record (downloadId: ${downloadItemId})`,
          error
        )
      return error
    })
  }

  /**
   * The record stays readable from memory until it is saved, then leaves the
   * buffer unless a `removeById` already dropped it.
   */
  async flush(downloadItemId: number): Promise<UnsafeTask> {
    const record = this.#buffer.get(downloadItemId)
    if (!record) {
      if (__DEV__)
        logger.debug(`Nothing to flush (downloadId: ${downloadItemId})`)
      return
    }

    return this.enqueue(async () => {
      const error = await this.persisted.save(record)
      if (__DEV__ && !error)
        logger.debug(`Flush record (downloadId: ${downloadItemId})`)
      if (this.#buffer.get(downloadItemId) === record)
        this.#buffer.delete(downloadItemId)
      return error
    })
  }

  private enqueue(write: () => Promise<UnsafeTask>): Promise<UnsafeTask> {
    const run = this.#queue.then(write)
    this.#queue = run.catch(() => undefined)
    return run
  }
}
