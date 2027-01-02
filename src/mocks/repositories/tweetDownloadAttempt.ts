// SPDX-License-Identifier: MPL-2.0
import type { ITweetDownloadAttemptRepository } from '#domain/repositories/tweetDownloadAttempt'
import type { TweetDownloadAttempt } from '#domain/valueObjects/tweetDownloadAttempt'

export class MockTweetDownloadAttemptRepo implements ITweetDownloadAttemptRepository {
  findByDownloadId(
    _downloadId: number
  ): Promise<TweetDownloadAttempt | undefined> {
    throw new Error('Method not implemented.')
  }
  save(_attempt: TweetDownloadAttempt): Promise<void> {
    throw new Error('Method not implemented.')
  }
  removeByTweetId(_tweetId: string): Promise<void> {
    throw new Error('Method not implemented.')
  }
}
