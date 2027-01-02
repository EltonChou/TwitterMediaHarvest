// SPDX-License-Identifier: MPL-2.0
import { DownloadItemState as DownloadState } from '#domain/repositories/download'
import type { Downloads } from 'webextension-polyfill'

export const isDownloadInterrupted = (
  stateDelta: Downloads.StringDelta
): stateDelta is {
  current: DownloadState.Interrupted
  previous: DownloadState.InProgress
} =>
  stateDelta.current === DownloadState.Interrupted &&
  stateDelta.previous === DownloadState.InProgress

export const isDownloadCompleted = (
  stateDelta: Downloads.StringDelta
): stateDelta is {
  current: DownloadState.Complete
  previous: DownloadState.InProgress
} =>
  stateDelta.current === DownloadState.Complete &&
  stateDelta.previous === DownloadState.InProgress
