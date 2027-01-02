// SPDX-License-Identifier: MPL-2.0
import type { TweetDownloadAttempt } from '../valueObjects/tweetDownloadAttempt'

export interface ITweetDownloadAttemptRepository {
  findByDownloadId(
    downloadId: number
  ): Promise<TweetDownloadAttempt | undefined>
  /** Replaces the tweet's previous attempt, if any. */
  save(attempt: TweetDownloadAttempt): Promise<void>
  removeByTweetId(tweetId: string): Promise<void>
}
