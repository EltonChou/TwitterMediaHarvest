/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { Tweet } from '#domain/valueObjects/tweet'
import { TweetUser } from '#domain/valueObjects/tweetUser'
import {
  isSuccessResult,
  reduceToSuccesses,
  toErrorResult,
  toSuccessResult,
} from '#utils/result'
import { extractHashtags } from '../hashtag'
import { parseMedias } from '../tweetMedia'
import {
  isTimelineAddEntries,
  isTimelineAddToModule,
  isTimelinePinEntry,
  isTimelineTimelineItem,
  isTimelineTimelineModule,
  isTimelineTweet,
  isTweet,
  isTweetWithVisibilityResults,
} from './refinements'

export const parseTweet = (tweet: XApi.V2.Tweet): Tweet => {
  const media = parseMedias(tweet.media_entities2 ?? [])
  const user = tweet.core.user_results.result

  return new Tweet({
    id: tweet.rest_id,
    createdAt: new Date(tweet.details.created_at_ms),
    content: tweet.details.full_text,
    images: media.images,
    videos: media.videos,
    user: new TweetUser({
      displayName: user.core.name,
      screenName: user.core.screen_name,
      isProtected: user.privacy.protected,
      userId: user.rest_id,
    }),
    hashtags: (tweet.details.hashtag_entities ?? []).map(
      hashtag => hashtag.text
    ),
  })
}

/** Tweet ids are Snowflakes: the top 41 bits are ms since X's epoch. */
const X_EPOCH_MS = 1288834974657n

// Floored to the second, like `created_at_ms` from other endpoints.
const createdAtFromId = (id: string): Date =>
  new Date(Math.floor(Number((BigInt(id) >> 22n) + X_EPOCH_MS) / 1000) * 1000)

export const parseMediaGridTweet = (tweet: XApi.V2.MediaGridTweet): Tweet => {
  const media = parseMedias(tweet.media_entities2)
  const user = tweet.core.user_results.result

  return new Tweet({
    id: tweet.rest_id,
    createdAt: createdAtFromId(tweet.rest_id),
    content: tweet.details.full_text,
    images: media.images,
    videos: media.videos,
    user: new TweetUser({
      displayName: user.core.name,
      screenName: user.core.screen_name,
      // ponytail: privacy is absent from MediaGrid; nothing reads isPrivate
      // yet. Skip protected grids if that changes.
      isProtected: false,
      userId: user.rest_id,
    }),
    // MediaGrid has no hashtag_entities.
    hashtags: extractHashtags(tweet.details.full_text),
  })
}

// ponytail: tombstones and other result types have no new-format sample yet,
// so they are rejected here. Add them when one shows.
export const retrieveTweetFromTweetResult = (
  tweetResult: XApi.V2.TweetResult
): Result<XApi.V2.Tweet> => {
  const { result } = tweetResult
  const tweet = isTweetWithVisibilityResults(result) ? result.tweet : result
  if (isTweet(tweet)) return toSuccessResult(tweet)

  const msg = `Unsupported tweet result\n${JSON.stringify(tweetResult)}`

  if (__DEV__)
    // eslint-disable-next-line no-console
    console.warn(msg)

  return toErrorResult(new Error(msg))
}

/**
 * Returns the tweet, and the retweeted tweet if it is a retweet.
 * A retweet often has no media of its own, so expand before filtering by media.
 */
export const withRetweetedTweet = (tweet: XApi.V2.Tweet): XApi.V2.Tweet[] => {
  const retweeted = tweet.legacy?.retweeted_status_results
  if (!retweeted) return [tweet]

  const result = retrieveTweetFromTweetResult(retweeted)
  return isSuccessResult(result) ? [tweet, result.value] : [tweet]
}

const itemContentOf = (
  holder: XApi.V2.ItemContentHolder
): XApi.V2.ItemContent | undefined => holder.content ?? holder.itemContent

const itemContentsOf = (
  content: XApi.V2.EntryContent
): (XApi.V2.ItemContent | undefined)[] => {
  if (isTimelineTimelineItem(content)) return [itemContentOf(content)]
  if (isTimelineTimelineModule(content))
    return content.items.map(({ item }) => itemContentOf(item))
  return []
}

export const retrieveTweetsFromEntry = (
  entry: XApi.V2.TimelineEntry
): XApi.V2.Tweet[] =>
  reduceToSuccesses(
    itemContentsOf(entry.content)
      .filter(isTimelineTweet)
      .map(({ tweet_results }) => retrieveTweetFromTweetResult(tweet_results))
  )

/**
 * Unvalidated tweet nodes from any instruction, TimelineAddToModule included,
 * for timelines that mix full tweets and MediaGrid items (UserPhotoTimeline).
 */
export const tweetNodesFromInstruction = (
  instruction: XApi.V2.Instruction
): unknown[] => {
  const contents = isTimelineAddToModule(instruction)
    ? instruction.module_items.map(({ item }) => itemContentOf(item))
    : isTimelineAddEntries(instruction)
      ? instruction.entries.flatMap(entry => itemContentsOf(entry.content))
      : isTimelinePinEntry(instruction)
        ? itemContentsOf(instruction.entry.content)
        : []

  return contents
    .filter(isTimelineTweet)
    .map(({ tweet_results: { result } }) =>
      isTweetWithVisibilityResults(result) ? result.tweet : result
    )
}

export const retrieveTweetsFromInstruction = (
  instruction: XApi.V2.Instruction
): XApi.V2.Tweet[] => {
  if (isTimelineAddEntries(instruction))
    return instruction.entries.flatMap(retrieveTweetsFromEntry)
  if (isTimelinePinEntry(instruction))
    return retrieveTweetsFromEntry(instruction.entry)
  return []
}
