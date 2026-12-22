/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { ValueObject } from './base'
import type { TweetInfo } from './tweetInfo'

type TweetDownloadAttemptProps = {
  tweetInfo: TweetInfo
  downloadIds: readonly number[]
}

/** The browser downloads dispatched for one download request of a tweet. */
export class TweetDownloadAttempt extends ValueObject<TweetDownloadAttemptProps> {}
