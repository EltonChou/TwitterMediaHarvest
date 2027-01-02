// SPDX-License-Identifier: MPL-2.0
import { ValueObject } from './base'

export type DownloadHistoryTweetUserProps = {
  userId: string
  displayName: string
  screenName: string
}

export class DownloadHistoryTweetUser extends ValueObject<DownloadHistoryTweetUserProps> {}
