/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import Joi from 'joi'

export const isTimelineAddEntries = (
  instruction: XApi.V2.Instruction
): instruction is XApi.V2.TimelineAddEntries =>
  instruction.__typename === 'TimelineAddEntries'

export const isTimelinePinEntry = (
  instruction: XApi.V2.Instruction
): instruction is XApi.V2.TimelinePinEntry =>
  instruction.__typename === 'TimelinePinEntry'

export const isTimelineAddToModule = (
  instruction: XApi.V2.Instruction
): instruction is XApi.V2.TimelineAddToModule =>
  instruction.__typename === 'TimelineAddToModule'

export const isTimelineTimelineItem = (
  content: XApi.V2.EntryContent
): content is XApi.V2.TimelineTimelineItem =>
  content.__typename === 'TimelineTimelineItem'

export const isTimelineTimelineModule = (
  content: XApi.V2.EntryContent
): content is XApi.V2.TimelineTimelineModule =>
  content.__typename === 'TimelineTimelineModule'

export const isTimelineTweet = (
  content: XApi.V2.ItemContent | undefined
): content is XApi.V2.TimelineTweet => content?.__typename === 'TimelineTweet'

export const isTweetWithVisibilityResults = (
  item: { __typename: string } | undefined
): item is XApi.V2.TweetWithVisibilityResults =>
  item?.__typename === 'TweetWithVisibilityResults' &&
  typeof (item as XApi.V2.TweetWithVisibilityResults).tweet === 'object'

export const isMediaTweet = (tweet: XApi.V2.Tweet): boolean =>
  (tweet.media_entities2?.length ?? 0) > 0

const userSchema: Joi.ObjectSchema<XApi.V2.User> = Joi.object({
  __typename: Joi.valid('User').required(),
  rest_id: Joi.string().required(),
  core: Joi.object({
    name: Joi.string().allow('').required(),
    screen_name: Joi.string().required(),
  })
    .required()
    .unknown(true),
  privacy: Joi.object({
    protected: Joi.boolean().required(),
  })
    .required()
    .unknown(true),
}).unknown(true)

// Validates every field `parseTweet` reads.
const tweetSchema: Joi.ObjectSchema<XApi.V2.Tweet> = Joi.object({
  __typename: Joi.valid('Tweet').required(),
  rest_id: Joi.string().required(),
  core: Joi.object({
    user_results: Joi.object({ result: userSchema.required() })
      .required()
      .unknown(true),
  })
    .required()
    .unknown(true),
  details: Joi.object({
    created_at_ms: Joi.number().required(),
    full_text: Joi.string().allow('').required(),
    hashtag_entities: Joi.array().optional(),
  })
    .required()
    .unknown(true),
  media_entities2: Joi.array().optional(),
}).unknown(true)

export const isTweet = (item: unknown): item is XApi.V2.Tweet =>
  tweetSchema.validate(item).error === undefined

const restIdTweetBodySchema: Joi.ObjectSchema<XApi.V2.TweetResultByRestIdBody> =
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

export const isRestIdTweetBody = (
  body: unknown
): body is XApi.V2.TweetResultByRestIdBody =>
  restIdTweetBodySchema.validate(body).error === undefined

// Accept only MediaGrid tweets whose media are all photos: grid gifs and
// videos carry no variants, and a partly cached tweet would lose them.
const mediaGridTweetSchema: Joi.ObjectSchema<XApi.V2.MediaGridTweet> =
  Joi.object({
    __typename: Joi.valid('Tweet').required(),
    rest_id: Joi.string().required(),
    core: Joi.object({
      user_results: Joi.object({
        result: userSchema
          .fork('privacy', schema => schema.optional())
          .required(),
      })
        .required()
        .unknown(true),
    })
      .required()
      .unknown(true),
    details: Joi.object({
      full_text: Joi.string().allow('').required(),
    })
      .required()
      .unknown(true),
    media_entities2: Joi.array()
      .items(
        Joi.object({
          type: Joi.valid('photo').required(),
          media_url_https: Joi.string().required(),
        }).unknown(true)
      )
      .min(1)
      .required(),
  }).unknown(true)

export const isMediaGridTweet = (
  item: unknown
): item is XApi.V2.MediaGridTweet =>
  mediaGridTweetSchema.validate(item).error === undefined
