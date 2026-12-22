/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { DomainEventHandler } from '#domain/eventPublisher'
import type { IDownloadRepository } from '#domain/repositories/download'
import { DownloadItemState } from '#domain/repositories/download'
import type { ITweetDownloadAttemptRepository } from '#domain/repositories/tweetDownloadAttempt'
import { TweetDownloadAttempt } from '#domain/valueObjects/tweetDownloadAttempt'
import { makeTweetDownloadSucceededNotice } from '#libs/webExtMessage/messages/tweetDownloadSucceeded'

type BroadcastToContentScripts = (message: unknown) => void

/**
 * Uses the browser's download state as the source of truth:
 * - every file complete: broadcast success and forget the attempt
 * - a file interrupted or gone: forget the attempt (failures are broadcast
 *   by their own handlers)
 * - otherwise keep waiting for the next file event
 */
const settle = async (
  attempt: TweetDownloadAttempt,
  attemptRepo: ITweetDownloadAttemptRepository,
  downloadRepo: IDownloadRepository,
  broadcast: BroadcastToContentScripts
) => {
  const { tweetId, downloadIds } = attempt.mapBy(props => ({
    tweetId: props.tweetInfo.mapBy(info => info.tweetId),
    downloadIds: props.downloadIds,
  }))
  const items = await Promise.all(
    downloadIds.map(id => downloadRepo.getById(id))
  )

  if (items.some(item => !item || item.state === DownloadItemState.Interrupted))
    return attemptRepo.removeByTweetId(tweetId)

  if (items.every(item => item?.state === DownloadItemState.Complete)) {
    broadcast(makeTweetDownloadSucceededNotice(tweetId))
    return attemptRepo.removeByTweetId(tweetId)
  }
}

/**
 * Stores the tweet's download attempt, then settles it at once: small files
 * can finish before the attempt is stored, so no file event would follow.
 */
export const trackTweetDownloadAttempt =
  (
    attemptRepo: ITweetDownloadAttemptRepository,
    downloadRepo: IDownloadRepository,
    broadcast: BroadcastToContentScripts
  ): DomainEventHandler<TweetDownloadDispatchedEvent> =>
  async event => {
    const attempt = new TweetDownloadAttempt({
      tweetInfo: event.tweetInfo,
      downloadIds: event.downloadIds,
    })
    await attemptRepo.save(attempt)
    await settle(attempt, attemptRepo, downloadRepo, broadcast)
  }

/** Settles the attempt a completed or interrupted download belongs to. */
export const settleTweetDownloadAttempt =
  (
    attemptRepo: ITweetDownloadAttemptRepository,
    downloadRepo: IDownloadRepository,
    broadcast: BroadcastToContentScripts
  ): DomainEventHandler<DownloadEvent> =>
  async event => {
    const attempt = await attemptRepo.findByDownloadId(event.downloadId)
    if (attempt) await settle(attempt, attemptRepo, downloadRepo, broadcast)
  }
