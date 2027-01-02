// SPDX-License-Identifier: MPL-2.0
import type { TweetInfo } from '#domain/valueObjects/tweetInfo'
import { DomainEvent } from './base'

export default class TweetApiFailed
  extends DomainEvent
  implements TweetApiErrorEvent
{
  readonly tweetInfo: TweetInfo
  readonly code: number

  constructor(tweetInfo: TweetInfo, code: number) {
    super('api:twitter:failed')
    this.tweetInfo = tweetInfo
    this.code = code
  }
}
