// SPDX-License-Identifier: MPL-2.0
import type { TweetInfo } from '#domain/valueObjects/tweetInfo'
import { DomainEvent } from './base'

export default class TweetParsingFailed
  extends DomainEvent
  implements TweetInfoEvent
{
  readonly tweetInfo: TweetInfo

  constructor(tweetInfo: TweetInfo) {
    super('parse:tweet:failed')
    this.tweetInfo = tweetInfo
  }
}
