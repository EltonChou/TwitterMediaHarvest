/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { ITweetDownloadAttemptRepository } from '#domain/repositories/tweetDownloadAttempt'
import { TweetDownloadAttempt } from '#domain/valueObjects/tweetDownloadAttempt'
import { TweetInfo } from '#domain/valueObjects/tweetInfo'
import type { IStorageProxy } from '#libs/storageProxy'
import type { TweetDownloadAttemptCollection } from '#schema'

type Collection =
  TweetDownloadAttemptCollection['tweetDownloadAttemptCollection']

/**
 * Meant for `storage.session`: attempts survive a service worker restart while
 * long downloads run, and are cleared with the browser session, like the
 * downloads they track.
 */
export class TweetDownloadAttemptRepository implements ITweetDownloadAttemptRepository {
  /** Changes run one at a time: each reads the whole collection, then writes it back. */
  // ponytail: per-instance queue; fine while only the service worker writes this key
  #queue: Promise<unknown> = Promise.resolve()

  constructor(
    readonly storageProxy: IStorageProxy<TweetDownloadAttemptCollection>
  ) {}

  async findByDownloadId(
    downloadId: number
  ): Promise<TweetDownloadAttempt | undefined> {
    // ponytail: linear scan; attempts only live until their downloads settle
    const item = Object.values(await this.getCollection()).find(item =>
      item.downloadIds.includes(downloadId)
    )
    if (!item) return undefined

    return new TweetDownloadAttempt({
      tweetInfo: new TweetInfo(item.tweetInfo),
      downloadIds: item.downloadIds,
    })
  }

  async save(attempt: TweetDownloadAttempt): Promise<void> {
    const item = attempt.mapBy(props => ({
      tweetInfo: props.tweetInfo.mapBy(info => ({ ...info })),
      downloadIds: [...props.downloadIds],
    }))
    await this.updateCollection(collection => ({
      ...collection,
      [item.tweetInfo.tweetId]: item,
    }))
  }

  async removeByTweetId(tweetId: string): Promise<void> {
    await this.updateCollection(({ [tweetId]: _removed, ...rest }) => rest)
  }

  private updateCollection(
    update: (collection: Collection) => Collection
  ): Promise<void> {
    const run = this.#queue.then(async () =>
      this.setCollection(update(await this.getCollection()))
    )
    this.#queue = run.catch(() => undefined)
    return run
  }

  private async getCollection(): Promise<Collection> {
    const value = await this.storageProxy.getItemByKey(
      'tweetDownloadAttemptCollection'
    )
    return value?.tweetDownloadAttemptCollection ?? {}
  }

  private async setCollection(collection: Collection): Promise<void> {
    await this.storageProxy.setItem({
      tweetDownloadAttemptCollection: collection,
    })
  }
}
