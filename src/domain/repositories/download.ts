// SPDX-License-Identifier: MPL-2.0
export type DownloadQuery = {
  id?: number
  limit?: number
}

export const enum DownloadItemState {
  InProgress = 'in_progress',
  Interrupted = 'interrupted',
  Complete = 'complete',
}

export type DownloadItem = {
  id: number
  state?: `${DownloadItemState}`
  filename: string
  fileSize: number
  url: string
  byExtensionId?: string
  mime?: string
}

export interface IDownloadRepository<
  Query = DownloadQuery,
  Item = DownloadItem,
> {
  getById(id: number): Promise<Item | undefined>
  search(query: Query): Promise<Item[]>
}
