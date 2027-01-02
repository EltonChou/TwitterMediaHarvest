// SPDX-License-Identifier: MPL-2.0
import type { DownloadRecord } from '../valueObjects/downloadRecord'

export interface IDownloadRecordRepository {
  getById(downloadItemId: number): AsyncResult<DownloadRecord>
  save(downloadRecord: DownloadRecord): Promise<UnsafeTask>
  removeById(downloadItemId: number): Promise<UnsafeTask>
}

/**
 * Keeps saved records in memory until `flush` writes them to storage, so the
 * download path never waits on storage.
 */
export interface IBufferedDownloadRecordRepository extends IDownloadRecordRepository {
  flush(downloadItemId: number): Promise<UnsafeTask>
}

export class DownloadRecordNotFound extends Error {
  constructor(id: number) {
    super(`Download record not found. (id: ${id})`)
  }
}
