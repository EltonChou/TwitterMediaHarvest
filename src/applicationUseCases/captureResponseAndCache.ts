/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { ICache } from '#domain/repositories/cache'
import type { AsyncUseCase } from '#domain/useCases/base'
import type { Tweet } from '#domain/valueObjects/tweet'
import { isMediaTweet } from '#libs/XApi/parsers/v1/refinements'
import {
  eagerParseTweet,
  parseTweet,
  retrieveTweetFromTweetResult,
  retrieveTweetsFromDeviceFollow,
  retrieveTweetsFromInstruction,
} from '#libs/XApi/parsers/v1/tweet'
import {
  isMediaGridTweet,
  isMediaTweet as isMediaTweetV2,
  isTweet as isTweetV2,
} from '#libs/XApi/parsers/v2/refinements'
import {
  parseMediaGridTweet,
  parseTweet as parseTweetV2,
  retrieveTweetFromTweetResult as retrieveTweetFromTweetResultV2,
  retrieveTweetsFromInstruction as retrieveTweetsFromInstructionV2,
  tweetNodesFromInstruction,
  withRetweetedTweet,
} from '#libs/XApi/parsers/v2/tweet'
import { ResponseType } from '#libs/webExtMessage'
import { isErrorResult, toErrorResult, toSuccessResult } from '#utils/result'
import Joi from 'joi'

export interface CaptureResponseAndCacheCommand {
  type: ResponseType
  body: string
}

export interface InfraProvider {
  tweetResponseCache: ICache<Tweet>
}

export class CaptureResponseAndCache implements AsyncUseCase<
  CaptureResponseAndCacheCommand,
  UnsafeTask
> {
  constructor(readonly infra: InfraProvider) {}

  protected cacheTweets(tweet: Tweet | Tweet[]) {
    const isMultiple = Array.isArray(tweet)

    if (__DEV__)
      // eslint-disable-next-line no-console
      console.debug(`Cache ${isMultiple ? tweet.length : 1} tweet(s)`)

    if (isMultiple) return this.infra.tweetResponseCache.saveAll(...tweet)
    return this.infra.tweetResponseCache.save(tweet)
  }

  protected async processUserTimelineResponse(
    body: string
  ): Promise<UnsafeTask> {
    const { value, error: schemaError } = validateBody(body, userTweetsSchema)
    if (schemaError) return schemaError

    const mediaTweets = retriveMediaTweetsFromInstructions(
      value.data.user.result.timeline.timeline.instructions
    )

    return this.cacheTweets(mediaTweets)
  }

  protected async processRestTweetByIdResponse(
    body: string
  ): Promise<UnsafeTask> {
    const { value, error: schemaError } = validateBody(body, restBodySchema)
    if (schemaError) return schemaError

    const result = retrieveTweetFromTweetResult(value.data.tweetResult)
    if (isErrorResult(result)) return
    if (!isMediaTweet(result.value)) return

    return this.cacheTweets(parseTweet(result.value))
  }

  protected async processTweetDetailResponse(
    body: string
  ): Promise<UnsafeTask> {
    const { value, error: schemaError } = validateBody(body, detailBodySchema)
    if (schemaError) return schemaError

    const mediaTweets = retriveMediaTweetsFromInstructions(
      value.data.threaded_conversation_with_injections_v2.instructions
    )

    return this.cacheTweets(mediaTweets)
  }

  protected async processHomeTimelineResponse(
    body: string
  ): Promise<UnsafeTask> {
    const { value, error: schemaError } = validateBody(
      body,
      homeTimelineBodySchema
    )
    if (schemaError) return schemaError

    const mediaTweets = retriveMediaTweetsFromInstructions(
      value.data.home.home_timeline_urt.instructions
    )

    return this.cacheTweets(mediaTweets)
  }

  protected async processBookmarkTimelineResponse(
    body: string
  ): Promise<UnsafeTask> {
    const { value, error: schemaError } = validateBody(
      body,
      bookmarkTimelineBodySchema
    )
    if (schemaError) return schemaError

    const mediaTweets = retriveMediaTweetsFromInstructions(
      value.data.bookmark_timeline_v2.timeline.instructions
    )

    return this.cacheTweets(mediaTweets)
  }

  protected async processCommunitiesExploreTimelineResponse(
    body: string
  ): Promise<UnsafeTask> {
    const { value, error: schemaError } = validateBody(
      body,
      communitiesExploreTimelineBody
    )
    if (schemaError) return schemaError

    const mediaTweets = retriveMediaTweetsFromInstructions(
      value.data.viewer.explore_communities_timeline.timeline.instructions
    )

    return this.cacheTweets(mediaTweets)
  }

  protected async processListTimelineResponse(body: string) {
    const { value, error: schemaError } = validateBody(
      body,
      listTimelineBodySchema
    )
    if (schemaError) return schemaError

    const mediaTweets = retriveMediaTweetsFromInstructions(
      value.data.list.tweets_timeline.timeline.instructions
    )

    return this.cacheTweets(mediaTweets)
  }

  protected async processSearchTimelineResponse(body: string) {
    const { value, error: schemaError } = validateBody(
      body,
      searchTimelineBodySchema
    )
    if (schemaError) return schemaError

    const mediaTweets = retriveMediaTweetsFromInstructions(
      value.data.search_by_raw_query.search_timeline.timeline.instructions
    )

    return this.cacheTweets(mediaTweets)
  }

  protected async processV2TimelineResponse(
    body: string,
    { path, schema }: V2Timeline,
    parse: (instructions: XApi.V2.Instruction[]) => Tweet[] = parseTimelineV2
  ): Promise<UnsafeTask> {
    const { value, error: schemaError } = validateBody(body, schema)
    if (schemaError) return schemaError

    const timeline = path.reduce(
      (node, key) => node[key] as Record<string, unknown>,
      value
    )

    return this.cacheTweets(
      parse(timeline.instructions as XApi.V2.Instruction[])
    )
  }

  protected async processRestTweetByIdV2Response(
    body: string
  ): Promise<UnsafeTask> {
    const { value, error: schemaError } = validateBody(body, restBodyV2Schema)
    if (schemaError) return schemaError

    const result = retrieveTweetFromTweetResultV2(
      value.data.tweet_result_by_rest_id
    )
    if (isErrorResult(result)) return

    return this.cacheTweets(parseMediaTweetsV2([result.value]))
  }

  protected async processNotificationDeviceFollowResponse(body: string) {
    const { value, error: schemaError } = validateBody(
      body,
      deviceFollowBodySchema
    )
    if (schemaError) return schemaError

    const mediaTweets = retrieveTweetsFromDeviceFollow(value)

    return this.cacheTweets(mediaTweets)
  }

  async process({
    type,
    body,
  }: CaptureResponseAndCacheCommand): Promise<UnsafeTask<Error>> {
    let error: UnsafeTask = undefined
    // eslint-disable-next-line no-console
    if (__DEV__) console.debug(`Cache tweet response ${type}`)

    switch (type) {
      case ResponseType.TweetDetail:
        error = await this.processV2TimelineResponse(body, tweetDetailV2)
        if (error instanceof Joi.ValidationError)
          error = await this.processTweetDetailResponse(body)
        break

      // Same endpoint name serves both formats: try the new one first.
      case ResponseType.TweetResultByRestId:
        error = await this.processRestTweetByIdV2Response(body)
        if (error instanceof Joi.ValidationError)
          error = await this.processRestTweetByIdResponse(body)
        break

      case ResponseType.UserTweets:
      case ResponseType.UserHighlightsTweets:
      case ResponseType.UserTweetsAndReplies:
      case ResponseType.UserMedia:
      case ResponseType.Likes:
        error = await this.processUserTimelineResponse(body)
        break

      case ResponseType.HomeTimeline:
      case ResponseType.HomeLatestTimeline:
        // X also serves __typename instructions under the legacy "home" key.
        // The legacy parser accepts that envelope but silently drops all entries.
        error = await this.processV2TimelineResponse(body, homeV2)
        if (error instanceof Joi.ValidationError)
          error = await this.processV2TimelineResponse(body, homeTimelineV2)
        if (error instanceof Joi.ValidationError)
          error = await this.processHomeTimelineResponse(body)
        break

      // X may serve these profile endpoints in the legacy `data.user` shape.
      case ResponseType.UserOriginalsTimeline:
      case ResponseType.UserRepliesTimeline:
      case ResponseType.UserRepostsTimeline:
      case ResponseType.UserVideoTimeline:
      case ResponseType.UserArticlesTweets:
        error = await this.processV2TimelineResponse(body, v2Timelines[type]!)
        if (error instanceof Joi.ValidationError)
          error = await this.processUserTimelineResponse(body)
        break

      case ResponseType.UserPhotoTimeline:
        error = await this.processV2TimelineResponse(
          body,
          v2Timelines[type]!,
          parsePhotoTimelineV2
        )
        if (error instanceof Joi.ValidationError)
          error = await this.processUserTimelineResponse(body)
        break

      case ResponseType.CommunitiesExploreTimeline:
        error = await this.processCommunitiesExploreTimelineResponse(body)
        break

      case ResponseType.Bookmarks:
        error = await this.processBookmarkTimelineResponse(body)
        break

      case ResponseType.ListLatestTweetsTimeline:
        error = await this.processListTimelineResponse(body)
        break

      case ResponseType.SearchTimeline:
        error = await this.processSearchTimelineResponse(body)
        break

      case ResponseType.NotificationsDeviceFollow:
        error = await this.processNotificationDeviceFollowResponse(body)
        break

      default: {
        const timeline = v2Timelines[type]
        if (timeline)
          error = await this.processV2TimelineResponse(body, timeline)
        // eslint-disable-next-line no-console
        else if (__DEV__) console.debug(`Not implemented for ${type}`)
      }
    }

    if (error) this.handleError(error, type, body)

    return error
  }

  /* eslint-disable no-console */
  private handleError(error: Error, type: ResponseType, body: string) {
    if (error instanceof Joi.ValidationError) {
      console.group(`Invalid response body has been captured.`)
      console.warn(`Response type: ${type}`)
      console.warn(body)
      console.groupEnd()
    } else {
      console.error(error)
    }
  }
  /* eslint-enable no-console */
}

const parseJSON = (body: string) => {
  try {
    const content = JSON.parse(body)
    return toSuccessResult(content)
  } catch (error) {
    return toErrorResult(error as Error)
  }
}

const detailBodySchema: Joi.ObjectSchema<XApi.TweetDetailBody> = Joi.object({
  data: Joi.object({
    threaded_conversation_with_injections_v2: Joi.object({
      instructions: Joi.array().required(),
    })
      .required()
      .unknown(true),
  })
    .required()
    .unknown(true),
})

const restBodySchema: Joi.ObjectSchema<XApi.TweetByRestIdBody> = Joi.object({
  data: Joi.object({
    tweetResult: Joi.object({
      result: Joi.object().required().unknown(true),
    })
      .required()
      .unknown(true),
  })
    .required()
    .unknown(true),
})

const userTweetsSchema: Joi.ObjectSchema<XApi.UserTimelineBody> = Joi.object({
  data: Joi.object({
    user: Joi.object({
      result: Joi.object({
        __typename: Joi.valid('User').required(),
      })
        .unknown(true)
        .required(),
    })
      .required()
      .unknown(true),
  })
    .required()
    .unknown(true),
})

const homeTimelineBodySchema: Joi.ObjectSchema<XApi.HomeTimelineBody> =
  Joi.object({
    data: Joi.object({
      home: Joi.object({
        home_timeline_urt: Joi.object({
          instructions: Joi.array().required(),
        })
          .required()
          .unknown(true),
      })
        .required()
        .unknown(true),
    })
      .unknown(true)
      .required(),
  }).unknown(true)

const bookmarkTimelineBodySchema: Joi.ObjectSchema<XApi.BookmarkTimelineBody> =
  Joi.object({
    data: Joi.object({
      bookmark_timeline_v2: Joi.object({
        timeline: Joi.object({
          instructions: Joi.array().required(),
        })
          .required()
          .unknown(true),
      })
        .required()
        .unknown(true),
    })
      .required()
      .unknown(true),
  }).unknown(true)

const communitiesExploreTimelineBody: Joi.ObjectSchema<XApi.CommunitiesExploreTimelineBody> =
  Joi.object({
    data: Joi.object({
      viewer: Joi.object({
        explore_communities_timeline: Joi.object({
          timeline: Joi.object({
            instructions: Joi.array().required(),
          })
            .required()
            .unknown(true),
        }),
      }),
    })
      .required()
      .unknown(true),
  }).unknown(true)

const listTimelineBodySchema: Joi.ObjectSchema<XApi.ListTimelineBody> =
  Joi.object({
    data: Joi.object({
      list: Joi.object({
        tweets_timeline: Joi.object({
          timeline: Joi.object({
            instructions: Joi.array().required(),
          })
            .required()
            .unknown(true),
        }),
      }),
    })
      .required()
      .unknown(true),
  }).unknown(true)

const searchTimelineBodySchema: Joi.ObjectSchema<XApi.SearchTimelineBody> =
  Joi.object({
    data: Joi.object({
      search_by_raw_query: Joi.object({
        search_timeline: Joi.object({
          timeline: Joi.object({
            instructions: Joi.array().required(),
          })
            .required()
            .unknown(true),
        })
          .required()
          .unknown(true),
      }),
    })
      .required()
      .unknown(true),
  }).unknown(true)

type V2Timeline = {
  path: string[]
  schema: Joi.ObjectSchema<Record<string, unknown>>
}

/**
 * New-format timeline whose `instructions` is at `path`.
 * Every level of `path` must exist; extra keys are allowed.
 * New-format instructions carry `__typename` (legacy ones carry `type`),
 * which tells the formats apart when they share a path (e.g. TweetDetail).
 */
const v2Timeline = (...path: string[]): V2Timeline => ({
  path,
  schema: path.reduceRight<Joi.ObjectSchema>(
    (inner, key) => Joi.object({ [key]: inner.required() }).unknown(true),
    Joi.object({
      instructions: Joi.array()
        .items(
          Joi.object({ __typename: Joi.string().required() }).unknown(true)
        )
        .required(),
    }).unknown(true)
  ),
})

const profileTimeline = (timelineKey: string) =>
  v2Timeline(
    'data',
    'user_result_by_screen_name',
    'result',
    timelineKey,
    'timeline'
  )

const v2Timelines: Partial<Record<ResponseType, V2Timeline>> = {
  [ResponseType.UserOriginalsTimeline]: profileTimeline(
    'profile_user_originals_timeline'
  ),
  [ResponseType.UserRepliesTimeline]: profileTimeline(
    'profile_user_replies_timeline'
  ),
  [ResponseType.UserRepostsTimeline]: profileTimeline(
    'profile_user_reposts_timeline'
  ),
  [ResponseType.UserVideoTimeline]: profileTimeline(
    'profile_user_video_timeline'
  ),
  [ResponseType.UserPhotoTimeline]: profileTimeline(
    'profile_user_photo_timeline'
  ),
  [ResponseType.UserArticlesTweets]: profileTimeline(
    'profile_articles_timeline'
  ),
  [ResponseType.SearchByRawQuery]: v2Timeline(
    'data',
    'search_by_raw_query',
    'search_timeline',
    'timeline'
  ),
  [ResponseType.LikesQuery]: v2Timeline(
    'data',
    'user_result_by_rest_id',
    'result',
    'favorites_by_time_timeline_v2',
    'timeline'
  ),
  [ResponseType.BookmarkTimeline]: v2Timeline(
    'data',
    'bookmark_timeline_v2',
    'timeline'
  ),
  [ResponseType.TweetNotificationsQuery]: v2Timeline(
    'data',
    'viewer_v2',
    'user_results',
    'result',
    'tweet_notification_timeline',
    'timeline'
  ),
  [ResponseType.ListTimeline]: v2Timeline(
    'data',
    'list_by_rest_id_v2',
    'tweets_timeline',
    'timeline'
  ),
}

const homeV2 = v2Timeline('data', 'home', 'home_timeline_urt')
const homeTimelineV2 = v2Timeline('data', 'home_timeline', 'home_timeline_urt')

const tweetDetailV2 = v2Timeline(
  'data',
  'threaded_conversation_with_injections_v2'
)

const restBodyV2Schema: Joi.ObjectSchema<XApi.V2.TweetResultByRestIdBody> =
  Joi.object({
    data: Joi.object({
      tweet_result_by_rest_id: Joi.object({
        result: Joi.object().required().unknown(true),
      })
        .required()
        .unknown(true),
    })
      .required()
      .unknown(true),
  }).unknown(true)

const deviceFollowBodySchema: Joi.ObjectSchema<XApi.NotificationDeviceFollowBody> =
  Joi.object({
    globalObjects: Joi.object({
      users: Joi.object().required(),
      tweets: Joi.object().required(),
    })
      .required()
      .unknown(true),
  }).unknown(true)

function validateBody<T>(body: string, schema: Joi.ObjectSchema<T>): Result<T> {
  const jsonResult = parseJSON(body)
  if (isErrorResult(jsonResult)) return jsonResult

  const { value, error: schemaError } = schema.validate(jsonResult.value)
  if (schemaError) return toErrorResult(schemaError)

  return toSuccessResult(value)
}

function retriveMediaTweetsFromInstructions(instructions: XApi.Instruction[]) {
  return instructions
    .reduce<XApi.Tweet[]>(
      (tweets, instruction) =>
        tweets.concat(retrieveTweetsFromInstruction(instruction)),
      []
    )
    .filter(isMediaTweet)
    .map(eagerParseTweet)
    .flat()
}

function parseMediaTweetsV2(tweets: XApi.V2.Tweet[]) {
  return tweets
    .flatMap(withRetweetedTweet)
    .filter(isMediaTweetV2)
    .map(parseTweetV2)
}

function parseTimelineV2(instructions: XApi.V2.Instruction[]) {
  return parseMediaTweetsV2(
    instructions.flatMap(retrieveTweetsFromInstructionV2)
  )
}

/** Photo grid: full tweets parse as usual, trimmed MediaGrid items apart. */
function parsePhotoTimelineV2(instructions: XApi.V2.Instruction[]) {
  const nodes = instructions.flatMap(tweetNodesFromInstruction)
  const tweets = nodes.filter(isTweetV2)

  return [
    ...parseMediaTweetsV2(tweets),
    ...nodes
      .filter(node => !isTweetV2(node))
      .filter(isMediaGridTweet)
      .map(parseMediaGridTweet),
  ]
}
