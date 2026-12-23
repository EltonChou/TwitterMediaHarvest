/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { type InferMessage, defineMessage } from '../defineMessage'
import { WebExtAction } from './action'
import Joi from 'joi'

type TweetIdPayload = { tweetId: string }

const tweetIdSchema = Joi.object<TweetIdPayload, true>({
  tweetId: Joi.string().required(),
})

/** Asks the service worker to download the tweet's media. */
export const DownloadMediaMessage = defineMessage(
  WebExtAction.DownloadMedia,
  Joi.object<{ tweetId: string; screenName: string }, true>({
    tweetId: Joi.string().required(),
    screenName: Joi.string().required(),
  })
)
export type DownloadMediaMessage = InferMessage<typeof DownloadMediaMessage>

/** The tweet's files were dispatched; they are not saved yet. */
export const TweetDownloadAcceptedMessage = defineMessage(
  WebExtAction.TweetDownloadAccepted,
  tweetIdSchema
)
export type TweetDownloadAcceptedMessage = InferMessage<
  typeof TweetDownloadAcceptedMessage
>

export const TweetDownloadFailedMessage = defineMessage(
  WebExtAction.TweetDownloadFailed,
  Joi.object<{ tweetId: string; reason: string }, true>({
    tweetId: Joi.string().required(),
    reason: Joi.string().allow('').required(),
  })
)
export type TweetDownloadFailedMessage = InferMessage<
  typeof TweetDownloadFailedMessage
>

/** Every browser download of the tweet finished. */
export const TweetDownloadSucceededMessage = defineMessage(
  WebExtAction.TweetDownloadSucceeded,
  tweetIdSchema
)
export type TweetDownloadSucceededMessage = InferMessage<
  typeof TweetDownloadSucceededMessage
>
