/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { IExpirableCache } from '#domain/repositories/cache'
import type { ITweetCache } from '#domain/repositories/tweet'
import type { PropsOf } from '#domain/valueObjects/base'
import { Tweet } from '#domain/valueObjects/tweet'
import { TweetMedia } from '#domain/valueObjects/tweetMedia'
import { TweetUser } from '#domain/valueObjects/tweetUser'
import { ensureError } from '#utils/error'
import { toErrorResult, toSuccessResult } from '#utils/result'
import Joi from 'joi'

const mediaPropsSchema: Joi.ObjectSchema<PropsOf<TweetMedia>> = Joi.object({
  index: Joi.number().required(),
  type: Joi.valid('photo', 'thumbnail', 'video').required(),
  url: Joi.string().required(),
  available: Joi.boolean().optional().default(true),
  altText: Joi.string().optional(),
})

const userPropsSchema: Joi.ObjectSchema<PropsOf<TweetUser>> = Joi.object({
  isProtected: Joi.boolean().optional().default(false),
  displayName: Joi.string().required(),
  screenName: Joi.string().required(),
  userId: Joi.string().required(),
})

type TweetSchema = Omit<PropsOf<Tweet>, 'user' | 'images' | 'videos'> & {
  user: PropsOf<TweetUser>
  images: PropsOf<TweetMedia>[]
  videos: PropsOf<TweetMedia>[]
}

const tweetPropsSchema: Joi.ObjectSchema<TweetSchema> = Joi.object({
  createdAt: Joi.date().required(),
  content: Joi.string().allow('').required(),
  hashtags: Joi.array().items(Joi.string()).required(),
  id: Joi.string().required(),
  images: Joi.array().items(mediaPropsSchema).required(),
  videos: Joi.array().items(mediaPropsSchema).required(),
  user: userPropsSchema.required(),
})

// ponytail: entries saved before content moved into Tweet are
// `{ tweet, content }`. Remove once those have expired (DEFAULT_LIFETIME).
const flattenLegacy = (data: Record<string, unknown>) =>
  'tweet' in data ? { ...(data.tweet as object), content: data.content } : data

const DEFAULT_LIFETIME = 86400 as const // 24 hours, in seconds
const DEFAULT_CACHE_NAME = 'tweet-response' as const

export class TweetResponseCache implements ITweetCache, IExpirableCache<Tweet> {
  private cache?: Promise<Cache>

  /**
   * @param lifetime how long entries saved by this instance stay fresh, in
   * seconds. Entries already cached keep the lifetime they were saved with.
   * @param cacheName name of the cache to open in CacheStorage
   */
  constructor(
    private readonly lifetime: number = DEFAULT_LIFETIME,
    private readonly cacheName: string = DEFAULT_CACHE_NAME
  ) {}

  /**
   * Shares one pending open across concurrent callers, so a broken
   * CacheStorage fails once per batch. A failed open is forgotten and retried
   * on the next call.
   */
  protected getCache(): Promise<Cache> {
    return (this.cache ??= caches.open(this.cacheName).catch(error => {
      this.cache = undefined
      throw error
    }))
  }

  /**
   * @param cacheId tweet id
   */
  async get(cacheId: string): AsyncResult<Tweet | undefined, Error> {
    try {
      const cache = await this.getCache()
      const response = await cache.match(makeRequest(cacheId))
      if (!response) return toSuccessResult(undefined)

      const data = await response.json()

      const { value, error } = tweetPropsSchema.validate(flattenLegacy(data))
      if (error) return toErrorResult(error)

      return toSuccessResult(
        Tweet.create({
          ...value,
          videos: value.videos.map(TweetMedia.create),
          images: value.images.map(TweetMedia.create),
          user: TweetUser.create({ ...value.user }),
        })
      )
    } catch (error) {
      return toErrorResult(ensureError(error))
    }
  }

  async save(item: Tweet): Promise<UnsafeTask> {
    try {
      const cache = await this.getCache()

      // Chromium's put deletes the existing entry before creating the new one,
      // so a failed put may lose it (read from source, not observed). Don't
      // risk a usable hit just to refresh it.
      // Source: PutImpl, PutDidDeleteEntry and PutDidCreateEntry in
      // https://chromium.googlesource.com/chromium/src/+/refs/tags/153.0.8010.55/content/browser/cache_storage/cache_storage_cache.cc
      // Unverified: DeleteImpl and its callbacks were only seen as a summary.
      const cached = await cache.match(makeRequest(item.id))
      if (cached && !this.isExpired(cached)) return undefined

      const payload = JSON.stringify(item)
      const put = () =>
        cache.put(makeRequest(item.id), makeResponse(payload, this.lifetime))

      // Chromium's put returns kErrorExists for any OpenOrCreateEntry failure,
      // so "Entry already exists." may not mean the entry exists.
      // Source: PutDidCreateEntry in cache_storage_cache.cc (link above).
      // kErrorExists maps to that message with InvalidAccessError in
      // https://chromium.googlesource.com/chromium/src/+/refs/tags/153.0.8010.55/third_party/blink/renderer/modules/cache_storage/cache_storage_error.cc
      // Unverified: why the entry call fails.
      // ponytail: one blind retry, unproven against the real failure. Never
      // drop the cache here: downloads rely on its hits.
      await put().catch(put)
      return undefined
    } catch (error) {
      return ensureError(error)
    }
  }

  async saveAll(...items: Tweet[]): Promise<UnsafeTask> {
    if (items.length === 0) return
    try {
      await this.getCache()
    } catch (error) {
      return ensureError(error)
    }

    // A response can repeat a tweet (e.g. quoted and shown in full). Saving
    // both copies at once races match() then put() on the same entry.
    const uniqueItems = new Map(items.map(item => [item.id, item])).values()
    const errors = await Promise.all(
      Array.from(uniqueItems, item => this.save(item))
    )
    if (errors.some(error => error))
      return new AggregateError(
        errors.filter(Boolean),
        'Failed to cache some tweet response'
      )
  }

  /**
   * Clean all cache by dropping the whole cache storage and invalidating the
   * cached handle so it gets reopened lazily on the next access.
   */
  async clean(): Promise<UnsafeTask> {
    try {
      await caches.delete(this.cacheName)
      this.cache = undefined
      return undefined
    } catch (error) {
      return ensureError(error)
    }
  }

  async evictExpired(): Promise<UnsafeTask> {
    try {
      const cache = await this.getCache()
      const now = Date.now()
      const requests = await cache.keys()
      await Promise.all(
        requests.map(async request => {
          const response = await cache.match(request)
          if (!response || this.isExpired(response, now))
            await cache.delete(request)
        })
      )
      return undefined
    } catch (error) {
      return ensureError(error)
    }
  }

  /**
   * Past the lifetime the entry was saved with (`max-age`), or without a
   * parseable timestamp (e.g. entries written before the `Date` header was
   * added). Entries without `max-age` use the lifetime of this instance.
   */
  private isExpired(response: Response, now: number = Date.now()): boolean {
    const cachedAt = Date.parse(response.headers.get('Date') ?? '')
    const maxAge = /max-age=(\d+)/.exec(
      response.headers.get('Cache-Control') ?? ''
    )?.[1]
    const lifetime = maxAge ? Number(maxAge) : this.lifetime
    return Number.isNaN(cachedAt) || now - cachedAt > lifetime * 1000
  }
}

const makeRequest = (tweetId: string): Request => {
  return new Request(makeFakeTweetUrl(tweetId))
}

const makeFakeTweetUrl = (tweetId: string) =>
  `http://mediaharvest.local/tweets/${tweetId}`

const makeResponse = (payload: string, lifetime: number) => {
  return new Response(payload, {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': new TextEncoder()
        .encode(payload)
        .buffer.byteLength.toString(),
      'Cache-Control': `max-age=${lifetime}`,
      Date: new Date().toUTCString(),
    },
  })
}
