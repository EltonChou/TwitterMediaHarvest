/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { Tweet } from '#domain/valueObjects/tweet'
import { TweetMedia } from '#domain/valueObjects/tweetMedia'
import { stubCacheStorage } from '#mocks/cacheStorage'
import { generateTweet } from '#utils/test/tweet'
import { TweetResponseCache } from './tweetResponseCache'

const CACHE_TIME = 86400 // 24 hours, in seconds

/** Minimal in-memory stand-in for the Cache API. */
class FakeCache {
  private store = new Map<string, Response>()

  async keys(): Promise<Request[]> {
    return [...this.store.keys()].map(url => new Request(url))
  }

  async match(request: Request): Promise<Response | undefined> {
    return this.store.get(request.url)
  }

  async put(request: Request, response: Response): Promise<void> {
    this.store.set(request.url, response)
  }

  async delete(request: Request): Promise<boolean> {
    return this.store.delete(request.url)
  }
}

class TestableTweetResponseCache extends TweetResponseCache {
  constructor(
    private fakeCache: FakeCache,
    lifetime?: number
  ) {
    super(lifetime)
  }

  protected async getCache() {
    return this.fakeCache as unknown as Cache
  }
}

const makeResponseWithDate = (date: string): Response =>
  new Response('{}', { headers: { Date: date } })

describe('TweetResponseCache.save', () => {
  const item = { id: '1' } as Tweet
  const putError = new Error('Entry already exists.')

  it('retries a failed write once with a fresh response', async () => {
    const fakeCache = new FakeCache()
    const put = jest.spyOn(fakeCache, 'put').mockRejectedValueOnce(putError)
    const cache = new TestableTweetResponseCache(fakeCache)

    await expect(cache.save(item)).resolves.toBeUndefined()

    expect(put).toHaveBeenCalledTimes(2)
    expect(put.mock.calls[1]?.[1]).not.toBe(put.mock.calls[0]?.[1])
    expect(await fakeCache.keys()).toHaveLength(1)
  })

  it('returns the error when the retry fails too', async () => {
    const fakeCache = new FakeCache()
    const put = jest.spyOn(fakeCache, 'put').mockRejectedValue(putError)
    const cache = new TestableTweetResponseCache(fakeCache)

    await expect(cache.save(item)).resolves.toBe(putError)

    expect(put).toHaveBeenCalledTimes(2)
  })

  it('skips a tweet that is already cached and not expired', async () => {
    const fakeCache = new FakeCache()
    const request = new Request('http://mediaharvest.local/tweets/1')
    const cached = makeResponseWithDate(new Date().toUTCString())
    await fakeCache.put(request, cached)
    const put = jest.spyOn(fakeCache, 'put')
    const cache = new TestableTweetResponseCache(fakeCache)

    await expect(cache.save(item)).resolves.toBeUndefined()

    expect(put).not.toHaveBeenCalled()
    expect(await fakeCache.match(request)).toBe(cached)
  })

  it.each([
    [
      'expired',
      makeResponseWithDate(
        new Date(Date.now() - (CACHE_TIME + 60) * 1000).toUTCString()
      ),
    ],
    ['undated', new Response('{}')],
  ])('overwrites an %s entry', async (_, stale) => {
    const fakeCache = new FakeCache()
    const request = new Request('http://mediaharvest.local/tweets/1')
    await fakeCache.put(request, stale)
    const cache = new TestableTweetResponseCache(fakeCache)

    await expect(cache.save(item)).resolves.toBeUndefined()

    expect(await fakeCache.match(request)).not.toBe(stale)
  })
})

describe('TweetResponseCache cache name', () => {
  it.each([
    { name: 'default', cacheName: undefined, expected: 'tweet-response' },
    { name: 'custom', cacheName: 'custom-cache', expected: 'custom-cache' },
  ])('opens and cleans the $name cache', async ({ cacheName, expected }) => {
    const open = jest.fn().mockResolvedValue(new FakeCache())
    const deleteCache = jest.fn().mockResolvedValue(true)
    const restoreCacheStorage = stubCacheStorage({ open, delete: deleteCache })

    try {
      const cache = new TweetResponseCache(undefined, cacheName)
      await expect(cache.save({ id: '1' } as Tweet)).resolves.toBeUndefined()
      await expect(cache.clean()).resolves.toBeUndefined()
    } finally {
      restoreCacheStorage()
    }

    expect(open).toHaveBeenCalledWith(expected)
    expect(deleteCache).toHaveBeenCalledWith(expected)
  })
})

describe('TweetResponseCache lifetime', () => {
  const request = new Request('http://mediaharvest.local/tweets/1')

  it.each([
    { name: 'default', lifetime: undefined, maxAge: CACHE_TIME },
    { name: 'custom', lifetime: 60, maxAge: 60 },
  ])('writes the $name lifetime as max-age', async ({ lifetime, maxAge }) => {
    const fakeCache = new FakeCache()
    const cache = new TestableTweetResponseCache(fakeCache, lifetime)

    await cache.save({ id: '1' } as Tweet)

    const response = await fakeCache.match(request)
    expect(response?.headers.get('Cache-Control')).toBe(`max-age=${maxAge}`)
  })

  it.each([
    { name: 'evicts an entry past', age: 120, remaining: 0 },
    { name: 'keeps an entry within', age: 30, remaining: 1 },
  ])('$name a custom lifetime', async ({ age, remaining }) => {
    const fakeCache = new FakeCache()
    const cache = new TestableTweetResponseCache(fakeCache, 60)
    const cachedAt = new Date(Date.now() - age * 1000).toUTCString()
    await fakeCache.put(request, makeResponseWithDate(cachedAt))

    await expect(cache.evictExpired()).resolves.toBeUndefined()

    expect(await fakeCache.keys()).toHaveLength(remaining)
  })

  it.each([
    { name: 'shorter', own: 60, instance: 3600, expired: true },
    { name: 'longer', own: 3600, instance: 60, expired: false },
  ])(
    'respects an entry lifetime $name than its own',
    async ({ own, instance, expired }) => {
      const fakeCache = new FakeCache()
      const cache = new TestableTweetResponseCache(fakeCache, instance)
      const entry = new Response('{}', {
        headers: {
          Date: new Date(Date.now() - 120 * 1000).toUTCString(),
          'Cache-Control': `max-age=${own}`,
        },
      })
      await fakeCache.put(request, entry)
      const put = jest.spyOn(fakeCache, 'put').mockResolvedValue()

      await cache.save({ id: '1' } as Tweet)
      expect(put).toHaveBeenCalledTimes(expired ? 1 : 0)

      await expect(cache.evictExpired()).resolves.toBeUndefined()
      expect(await fakeCache.keys()).toHaveLength(expired ? 0 : 1)
    }
  )

  it('overwrites an entry past a custom lifetime on save', async () => {
    const fakeCache = new FakeCache()
    const cache = new TestableTweetResponseCache(fakeCache, 60)
    const stale = makeResponseWithDate(
      new Date(Date.now() - 120 * 1000).toUTCString()
    )
    await fakeCache.put(request, stale)

    await cache.save({ id: '1' } as Tweet)

    expect(await fakeCache.match(request)).not.toBe(stale)
  })
})

describe('TweetResponseCache.saveAll', () => {
  const items = [{ id: '1' }, { id: '2' }, { id: '3' }] as Tweet[]
  const openError = new Error('Unexpected internal error.')
  let open: jest.Mock
  let restoreCacheStorage: () => void

  beforeEach(() => {
    open = jest.fn()
    restoreCacheStorage = stubCacheStorage({ open })
  })

  afterEach(() => restoreCacheStorage())

  it('opens the cache once for the whole batch', async () => {
    open.mockResolvedValue(new FakeCache())
    const cache = new TweetResponseCache()

    await expect(cache.saveAll(...items)).resolves.toBeUndefined()

    expect(open).toHaveBeenCalledTimes(1)
  })

  it('returns the open error once instead of one per tweet', async () => {
    open.mockRejectedValue(openError)
    const cache = new TweetResponseCache()

    await expect(cache.saveAll(...items)).resolves.toBe(openError)

    expect(open).toHaveBeenCalledTimes(1)
  })

  it('saves each tweet once when the batch repeats it', async () => {
    const fakeCache = new FakeCache()
    const put = jest.spyOn(fakeCache, 'put')
    const cache = new TestableTweetResponseCache(fakeCache)

    await expect(
      cache.saveAll(...items, { id: '1' } as Tweet, { id: '2' } as Tweet)
    ).resolves.toBeUndefined()

    expect(put.mock.calls.map(([request]) => request.url)).toEqual([
      'http://mediaharvest.local/tweets/1',
      'http://mediaharvest.local/tweets/2',
      'http://mediaharvest.local/tweets/3',
    ])
  })

  it('opens the cache again after a failed open', async () => {
    open.mockRejectedValueOnce(openError).mockResolvedValue(new FakeCache())
    const cache = new TweetResponseCache()

    await cache.saveAll(...items)
    await expect(cache.saveAll(...items)).resolves.toBeUndefined()

    expect(open).toHaveBeenCalledTimes(2)
  })
})

describe('TweetResponseCache.get', () => {
  const request = new Request('http://mediaharvest.local/tweets/1')
  const tweet = generateTweet()
  const { content, ...tweetProps } = tweet.mapBy(props => props)

  it('reads a tweet saved in the current shape', async () => {
    const fakeCache = new FakeCache()
    const cache = new TestableTweetResponseCache(fakeCache)
    await fakeCache.put(request, new Response(JSON.stringify(tweet)))

    const { value } = await cache.get('1')

    expect(value).toMatchObject(tweet)
  })

  it('keeps altText of media through save and get', async () => {
    const fakeCache = new FakeCache()
    const cache = new TestableTweetResponseCache(fakeCache)
    const withAlt = Tweet.create({
      ...tweet.mapBy(p => p),
      images: [
        TweetMedia.create({
          type: 'photo',
          index: 0,
          url: 'https://foo.bar/a.png',
          altText: 'alt',
        }),
      ],
    })
    await cache.save(withAlt)

    const { value } = await cache.get(withAlt.id)

    expect(value?.mapBy(p => p.images[0].mapBy(m => m.altText))).toBe('alt')
  })

  // Remove once legacy `{ tweet, content }` entries have expired.
  it('reads a tweet saved in the legacy shape', async () => {
    const fakeCache = new FakeCache()
    const cache = new TestableTweetResponseCache(fakeCache)
    await fakeCache.put(
      request,
      new Response(JSON.stringify({ tweet: tweetProps, content }))
    )

    const { value } = await cache.get('1')

    expect(value).toMatchObject(tweet)
  })
})

describe('TweetResponseCache.evictExpired', () => {
  let fakeCache: FakeCache
  let cache: TestableTweetResponseCache

  beforeEach(() => {
    fakeCache = new FakeCache()
    cache = new TestableTweetResponseCache(fakeCache)
  })

  it('deletes entries past the TTL and keeps fresh ones', async () => {
    const expired = new Date(Date.now() - (CACHE_TIME + 60) * 1000)
    const fresh = new Date()

    await fakeCache.put(
      new Request('http://mediaharvest.local/tweets/expired'),
      makeResponseWithDate(expired.toUTCString())
    )
    await fakeCache.put(
      new Request('http://mediaharvest.local/tweets/fresh'),
      makeResponseWithDate(fresh.toUTCString())
    )

    const error = await cache.evictExpired()
    expect(error).toBeUndefined()

    const keys = await fakeCache.keys()
    const urls = keys.map(request => request.url)
    expect(urls).toContain('http://mediaharvest.local/tweets/fresh')
    expect(urls).not.toContain('http://mediaharvest.local/tweets/expired')
  })

  it('deletes entries without a parseable Date header', async () => {
    await fakeCache.put(
      new Request('http://mediaharvest.local/tweets/legacy'),
      new Response('{}')
    )

    const error = await cache.evictExpired()
    expect(error).toBeUndefined()

    const keys = await fakeCache.keys()
    expect(keys).toHaveLength(0)
  })
})
