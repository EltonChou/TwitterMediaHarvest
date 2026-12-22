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
import { toSuccessResult } from '#utils/result'

/**
 * ponytail: buffer lives in the service worker's memory; a worker restart
 * between dispatch and flush loses those records (flush runs right after
 * dispatch, so the window is tiny).
 */
export class BufferedDownloadRecordRepository implements IBufferedDownloadRecordRepository {
  readonly #buffer = new Map<number, DownloadRecord>()

  constructor(readonly persisted: IDownloadRecordRepository) {}

  async getById(downloadItemId: number): AsyncResult<DownloadRecord> {
    const record = this.#buffer.get(downloadItemId)
    return record
      ? toSuccessResult(record)
      : this.persisted.getById(downloadItemId)
  }

  async save(downloadRecord: DownloadRecord): Promise<UnsafeTask> {
    this.#buffer.set(
      downloadRecord.mapBy(props => props.downloadId),
      downloadRecord
    )
  }

  async removeById(downloadItemId: number): Promise<UnsafeTask> {
    this.#buffer.delete(downloadItemId)
    return this.persisted.removeById(downloadItemId)
  }

  async flush(downloadItemId: number): Promise<UnsafeTask> {
    const record = this.#buffer.get(downloadItemId)
    if (!record) return
    this.#buffer.delete(downloadItemId)
    return this.persisted.save(record)
  }
}
