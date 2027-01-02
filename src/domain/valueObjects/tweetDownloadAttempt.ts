// SPDX-License-Identifier: MPL-2.0
import { ValueObject } from './base'
import type { TweetInfo } from './tweetInfo'

type TweetDownloadAttemptProps = {
  tweetInfo: TweetInfo
  downloadIds: readonly number[]
}

/** The browser downloads dispatched for one download request of a tweet. */
export class TweetDownloadAttempt extends ValueObject<TweetDownloadAttemptProps> {}
