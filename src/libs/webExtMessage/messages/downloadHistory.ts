/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { type InferMessage, defineMessage } from '../defineMessage'
import { WebExtAction } from './action'
import Joi from 'joi'

export const CheckDownloadHistoryMessage = defineMessage(
  WebExtAction.CheckDownloadHistory,
  Joi.object<{ tweetId: string }, true>({ tweetId: Joi.string().required() })
)
export type CheckDownloadHistoryMessage = InferMessage<
  typeof CheckDownloadHistoryMessage
>

export const DownloadHistoryCheckedMessage = defineMessage(
  WebExtAction.DownloadHistoryChecked,
  Joi.object<{ tweetId: string; isExist: boolean }, true>({
    tweetId: Joi.string().required(),
    isExist: Joi.boolean().required(),
  })
)
export type DownloadHistoryCheckedMessage = InferMessage<
  typeof DownloadHistoryCheckedMessage
>
