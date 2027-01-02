// SPDX-License-Identifier: MPL-2.0
import type { TweetInfo } from '#domain/valueObjects/tweetInfo'
import { DomainEvent } from './base'

type BrowserDownloadDispatchFailedInitParams = {
  reason: Error | string
  tweetInfo: TweetInfo
}

export default class BrowserDownloadDispatchFailed
  extends DomainEvent
  implements BrowserDownloadDispatchFailedEvent
{
  readonly reason: Error | string
  readonly tweetInfo: TweetInfo

  constructor(params: BrowserDownloadDispatchFailedInitParams) {
    super('download:status:dispatch-failed:browser')
    this.reason = params.reason
    this.tweetInfo = params.tweetInfo
  }
}
