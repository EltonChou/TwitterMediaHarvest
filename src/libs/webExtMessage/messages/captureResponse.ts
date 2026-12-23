/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { type InferMessage, defineMessage } from '../defineMessage'
import { WebExtAction } from './action'
import Joi from 'joi'

export const enum ResponseType {
  TweetDetail = 'TweetDetail',
  TweetResultByRestId = 'TweetResultByRestId',
  UserTweets = 'UserTweets',
  UserMedia = 'UserMedia',
  HomeTimeline = 'HomeTimeline',
  HomeLatestTimeline = 'HomeLatestTimeline',
  UserTweetsAndReplies = 'UserTweetsAndReplies',
  UserHighlightsTweets = 'UserHighlightsTweets',
  UserArticlesTweets = 'UserArticlesTweets',
  Bookmarks = 'Bookmarks',
  Likes = 'Likes',
  CommunitiesExploreTimeline = 'CommunitiesExploreTimeline',
  ListLatestTweetsTimeline = 'ListLatestTweetsTimeline',
  SearchTimeline = 'SearchTimeline',
  UserOriginalsTimeline = 'UserOriginalsTimeline',
  SearchByRawQuery = 'SearchByRawQuery',
  UserRepliesTimeline = 'UserRepliesTimeline',
  UserRepostsTimeline = 'UserRepostsTimeline',
  UserVideoTimeline = 'UserVideoTimeline',
  UserPhotoTimeline = 'UserPhotoTimeline',
  LikesQuery = 'likesQuery',
  BookmarkTimeline = 'BookmarkTimeline',
  TweetNotificationsQuery = 'tweetNotificationsQuery',
  ListTimeline = 'ListTimeline',
  NotificationsDeviceFollow = 'NotificationDeviceFollow',
  Unknown = 0,
}

/** Every response type but `Unknown`, which is never captured. */
export type CapturedResponseType = Exclude<ResponseType, ResponseType.Unknown>

/** An X API response the page received, for the service worker to cache. */
export const CaptureResponseMessage = defineMessage(
  WebExtAction.CaptureResponse,
  Joi.object<{ type: CapturedResponseType; body: string }, true>({
    type: Joi.string()
      .valid(
        ResponseType.TweetDetail,
        ResponseType.TweetResultByRestId,
        ResponseType.UserTweets,
        ResponseType.UserMedia,
        ResponseType.HomeTimeline,
        ResponseType.UserTweetsAndReplies,
        ResponseType.UserHighlightsTweets,
        ResponseType.UserArticlesTweets,
        ResponseType.Bookmarks,
        ResponseType.Likes,
        ResponseType.CommunitiesExploreTimeline,
        ResponseType.ListLatestTweetsTimeline,
        ResponseType.HomeLatestTimeline,
        ResponseType.SearchTimeline,
        ResponseType.UserOriginalsTimeline,
        ResponseType.SearchByRawQuery,
        ResponseType.UserRepliesTimeline,
        ResponseType.UserRepostsTimeline,
        ResponseType.UserVideoTimeline,
        ResponseType.UserPhotoTimeline,
        ResponseType.LikesQuery,
        ResponseType.BookmarkTimeline,
        ResponseType.TweetNotificationsQuery,
        ResponseType.ListTimeline,
        ResponseType.NotificationsDeviceFollow
      )
      .required(),
    body: Joi.string().required(),
  })
)
export type CaptureResponseMessage = InferMessage<typeof CaptureResponseMessage>
