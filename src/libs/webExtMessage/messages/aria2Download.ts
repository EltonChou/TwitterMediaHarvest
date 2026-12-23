/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { type InferMessage, defineMessage } from '../defineMessage'
import { WebExtExternalAction } from './action'
import Joi from 'joi'

/** Sent to the aria2 extension; it reads the payload only. */
export const Aria2DownloadMessage = defineMessage(
  WebExtExternalAction.Aria2Download,
  Joi.object<{ url: string; filename: string; referrer: string }, true>({
    url: Joi.string().required(),
    filename: Joi.string().required(),
    referrer: Joi.string().required(),
  })
)
export type Aria2DownloadMessage = InferMessage<typeof Aria2DownloadMessage>
