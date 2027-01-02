// SPDX-License-Identifier: MPL-2.0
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
