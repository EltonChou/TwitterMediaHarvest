/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { TweetDownloadAttempt } from '../valueObjects/tweetDownloadAttempt'

export interface ITweetDownloadAttemptRepository {
  findByDownloadId(
    downloadId: number
  ): Promise<TweetDownloadAttempt | undefined>
  /** Replaces the tweet's previous attempt, if any. */
  save(attempt: TweetDownloadAttempt): Promise<void>
  removeByTweetId(tweetId: string): Promise<void>
}
