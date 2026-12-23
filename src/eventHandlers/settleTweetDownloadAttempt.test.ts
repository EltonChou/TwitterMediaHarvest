/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import DownloadCompleted from '#domain/events/DownloadCompleted'
import TweetDownloadDispatched from '#domain/events/TweetDownloadDispatched'
import type { DownloadItem } from '#domain/repositories/download'
import { DownloadItemState } from '#domain/repositories/download'
import { TweetDownloadAttempt } from '#domain/valueObjects/tweetDownloadAttempt'
import { TweetInfo } from '#domain/valueObjects/tweetInfo'
import { TweetDownloadAttemptRepository } from '#infra/repositories/tweetDownloadAttempt'
import { TweetDownloadSucceededMessage } from '#libs/webExtMessage'
import { MockEventPublisher } from '#mocks/eventPublisher'
import { MockDownloadRepo } from '#mocks/repositories/download'
import { InMemoryStorageProxy } from '#mocks/storageProxy'
import type { TweetDownloadAttemptCollection } from '#schema'
import { generateDownloadItem } from '#utils/test/downloadItem'
import {
  settleTweetDownloadAttempt,
  trackTweetDownloadAttempt,
} from './settleTweetDownloadAttempt'

const tweetInfo = new TweetInfo({ tweetId: '123', screenName: 'alice' })
const publisher = new MockEventPublisher()

/** `undefined` state means the download item no longer exists. */
const setup = (states: (`${DownloadItemState}` | undefined)[]) => {
  const attemptRepo = new TweetDownloadAttemptRepository(
    new InMemoryStorageProxy<TweetDownloadAttemptCollection>()
  )
  const downloadRepo = new MockDownloadRepo()
  jest
    .spyOn(downloadRepo, 'getById')
    .mockImplementation(
      async (id): Promise<DownloadItem | undefined> =>
        states[id] === undefined
          ? undefined
          : generateDownloadItem({ id, state: states[id] })
    )
  const broadcast = jest.fn()
  const downloadIds = states.map((_, id) => id)
  return { attemptRepo, downloadRepo, broadcast, downloadIds }
}

afterEach(() => jest.restoreAllMocks())

const cases = [
  {
    name: 'all complete',
    states: [DownloadItemState.Complete, DownloadItemState.Complete],
    succeeded: true,
  },
  {
    name: 'one in progress',
    states: [DownloadItemState.Complete, DownloadItemState.InProgress],
    kept: true,
  },
  {
    name: 'one interrupted',
    states: [DownloadItemState.Complete, DownloadItemState.Interrupted],
  },
  { name: 'one missing', states: [DownloadItemState.Complete, undefined] },
] as const

describe('trackTweetDownloadAttempt', () => {
  it.each(cases)(
    'settles at once when $name',
    async ({ states, ...expected }) => {
      const { attemptRepo, downloadRepo, broadcast, downloadIds } = setup([
        ...states,
      ])

      await trackTweetDownloadAttempt(
        attemptRepo,
        downloadRepo,
        broadcast
      )(new TweetDownloadDispatched(tweetInfo, downloadIds), publisher)

      expect(broadcast.mock.calls).toEqual(
        'succeeded' in expected
          ? [[TweetDownloadSucceededMessage.make({ tweetId: '123' })]]
          : []
      )
      expect(await attemptRepo.findByDownloadId(0)).toEqual(
        'kept' in expected ? expect.any(TweetDownloadAttempt) : undefined
      )
    }
  )
})

describe('settleTweetDownloadAttempt', () => {
  it.each(cases)(
    'on a file event, settles when $name',
    async ({ states, ...expected }) => {
      const { attemptRepo, downloadRepo, broadcast, downloadIds } = setup([
        ...states,
      ])
      await attemptRepo.save(
        new TweetDownloadAttempt({ tweetInfo, downloadIds })
      )

      await settleTweetDownloadAttempt(
        attemptRepo,
        downloadRepo,
        broadcast
      )(new DownloadCompleted(0), publisher)

      expect(broadcast.mock.calls).toEqual(
        'succeeded' in expected
          ? [[TweetDownloadSucceededMessage.make({ tweetId: '123' })]]
          : []
      )
      expect(await attemptRepo.findByDownloadId(0)).toEqual(
        'kept' in expected ? expect.any(TweetDownloadAttempt) : undefined
      )
    }
  )

  it('ignores a download that belongs to no attempt', async () => {
    const { attemptRepo, downloadRepo, broadcast } = setup([
      DownloadItemState.Complete,
    ])
    const getById = jest.spyOn(downloadRepo, 'getById')

    await settleTweetDownloadAttempt(
      attemptRepo,
      downloadRepo,
      broadcast
    )(new DownloadCompleted(0), publisher)

    expect(broadcast).not.toHaveBeenCalled()
    expect(getById).not.toHaveBeenCalled()
  })
})
