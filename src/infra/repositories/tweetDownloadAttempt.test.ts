/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { TweetDownloadAttempt } from '#domain/valueObjects/tweetDownloadAttempt'
import { TweetInfo } from '#domain/valueObjects/tweetInfo'
import { InMemoryStorageProxy } from '#mocks/storageProxy'
import type { TweetDownloadAttemptCollection } from '#schema'
import { TweetDownloadAttemptRepository } from './tweetDownloadAttempt'

const makeAttempt = (tweetId: string, downloadIds: number[]) =>
  new TweetDownloadAttempt({
    tweetInfo: new TweetInfo({ tweetId, screenName: 'alice' }),
    downloadIds,
  })

const toPlain = (attempt: TweetDownloadAttempt | undefined) =>
  attempt?.mapBy(props => ({
    tweetInfo: props.tweetInfo.mapBy(info => info),
    downloadIds: props.downloadIds,
  }))

describe('TweetDownloadAttemptRepository', () => {
  let repo: TweetDownloadAttemptRepository

  beforeEach(() => {
    repo = new TweetDownloadAttemptRepository(
      new InMemoryStorageProxy<TweetDownloadAttemptCollection>()
    )
  })

  it.each([
    { name: 'first file', downloadId: 1, tweetId: 'a' },
    { name: 'second file', downloadId: 2, tweetId: 'a' },
    { name: 'other tweet', downloadId: 3, tweetId: 'b' },
  ])('finds the attempt by its $name', async ({ downloadId, tweetId }) => {
    await repo.save(makeAttempt('a', [1, 2]))
    await repo.save(makeAttempt('b', [3]))

    const attempt = await repo.findByDownloadId(downloadId)

    expect(attempt?.mapBy(props => props.tweetInfo.mapBy(i => i.tweetId))).toBe(
      tweetId
    )
  })

  it('keeps the tweet info and download ids', async () => {
    await repo.save(makeAttempt('a', [1, 2]))

    expect(toPlain(await repo.findByDownloadId(1))).toEqual(
      toPlain(makeAttempt('a', [1, 2]))
    )
  })

  it('returns undefined for an unknown download id', async () => {
    await repo.save(makeAttempt('a', [1]))

    expect(await repo.findByDownloadId(9)).toBeUndefined()
  })

  it('replaces the previous attempt of the same tweet', async () => {
    await repo.save(makeAttempt('a', [1]))
    await repo.save(makeAttempt('a', [2]))

    expect(await repo.findByDownloadId(1)).toBeUndefined()
    expect(await repo.findByDownloadId(2)).toBeDefined()
  })

  it.each([
    {
      name: 'two saves',
      run: (repo: TweetDownloadAttemptRepository) =>
        Promise.all([
          repo.save(makeAttempt('a', [1])),
          repo.save(makeAttempt('b', [2])),
        ]),
      expected: { 1: true, 2: true },
    },
    {
      name: 'a save and a removal',
      run: async (repo: TweetDownloadAttemptRepository) => {
        await repo.save(makeAttempt('a', [1]))
        await Promise.all([
          repo.save(makeAttempt('b', [2])),
          repo.removeByTweetId('a'),
        ])
      },
      expected: { 1: false, 2: true },
    },
  ])(
    'keeps every change of $name at the same time',
    async ({ run, expected }) => {
      await run(repo)

      for (const [downloadId, isKept] of Object.entries(expected))
        expect(Boolean(await repo.findByDownloadId(Number(downloadId)))).toBe(
          isKept
        )
    }
  )

  it('removes only the given tweet', async () => {
    await repo.save(makeAttempt('a', [1]))
    await repo.save(makeAttempt('b', [2]))

    await repo.removeByTweetId('a')

    expect(await repo.findByDownloadId(1)).toBeUndefined()
    expect(await repo.findByDownloadId(2)).toBeDefined()
  })
})
