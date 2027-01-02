// SPDX-License-Identifier: MPL-2.0
import DownloadFailedNotificationInteracted from './DownloadFailedNotificationInteracted'

export default class DownloadFailedNotificationRetryButtonClicked extends DownloadFailedNotificationInteracted {
  constructor(downloadId: number) {
    super('notification:downloadFailed:retryButton:clicked', downloadId)
  }
}
