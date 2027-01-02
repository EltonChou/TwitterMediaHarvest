// SPDX-License-Identifier: MPL-2.0
import type { TweetInfo } from '#domain/valueObjects/tweetInfo'
import { DomainEvent } from './base'

export default class TweetDownloadDispatched
  extends DomainEvent
  implements TweetDownloadDispatchedEvent
{
  constructor(
    readonly tweetInfo: TweetInfo,
    readonly downloadIds: readonly number[]
  ) {
    super('download:status:dispatched:tweet')
  }
}
