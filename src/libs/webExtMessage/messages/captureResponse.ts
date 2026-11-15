/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { toErrorResult, toSuccessResult } from '#utils/result'
import {
  WebExtAction,
  WebExtMessage,
  WebExtMessageErrorResponse,
  WebExtMessagePayloadObject,
  WebExtMessageResponse,
} from './base'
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

type CaptureResponseMessagePayload = {
  type: ResponseType
  body: string
}

const messageSchema: Joi.ObjectSchema<
  WebExtMessagePayloadObject<
    WebExtAction.CaptureResponse,
    CaptureResponseMessagePayload
  >
> = Joi.object({
  action: Joi.valid(WebExtAction.CaptureResponse).required(),
  payload: Joi.object({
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
  }).required(),
})
export class CaptureResponseMessage implements WebExtMessage<
  WebExtAction.CaptureResponse,
  CaptureResponseMessagePayload
> {
  constructor(readonly payload: CaptureResponseMessagePayload) {}

  makeResponse(isOk: true): WebExtMessageResponse<WebExtAction.CaptureResponse>
  makeResponse(
    isOk: false,
    reason: string
  ): WebExtMessageErrorResponse<WebExtAction.CaptureResponse>
  makeResponse(
    ...args: [true] | [false, string]
  ):
    | WebExtMessageResponse<WebExtAction.CaptureResponse>
    | WebExtMessageErrorResponse<WebExtAction.CaptureResponse> {
    const [isOk, reason] = args
    return isOk
      ? { isResponse: true, action: WebExtAction.CaptureResponse, status: 'ok' }
      : {
          isResponse: true,
          action: WebExtAction.CaptureResponse,
          status: 'error',
          reason: reason,
        }
  }

  /**
   * @deprecated
   */
  toObject(): WebExtMessagePayloadObject<
    WebExtAction.CaptureResponse,
    CaptureResponseMessagePayload
  > {
    return this.toJSON()
  }

  toJSON(): WebExtMessagePayloadObject<
    WebExtAction.CaptureResponse,
    CaptureResponseMessagePayload
  > {
    return { action: WebExtAction.CaptureResponse, payload: this.payload }
  }

  static validate(message: unknown): Result<CaptureResponseMessage> {
    const { value, error } = messageSchema.validate(message)
    return error
      ? toErrorResult(error)
      : toSuccessResult(new CaptureResponseMessage(value.payload))
  }
}
