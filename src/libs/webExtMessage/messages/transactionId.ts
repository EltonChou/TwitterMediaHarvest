/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { type InferMessage, defineMessage } from '../defineMessage'
import { WebExtAction } from './action'
import Joi from 'joi'

/** Asks a content script for an X transaction id of the endpoint. */
export const RequestTransactionIdMessage = defineMessage(
  WebExtAction.RequestTransactionId,
  Joi.object<{ path: string; method: string }, true>({
    path: Joi.string().required(),
    method: Joi.string().required(),
  })
)
export type RequestTransactionIdMessage = InferMessage<
  typeof RequestTransactionIdMessage
>

export const TransactionIdGeneratedMessage = defineMessage(
  WebExtAction.TransactionIdGenerated,
  Joi.object<{ path: string; method: string; transactionId: string }, true>({
    path: Joi.string().required(),
    method: Joi.string().required(),
    transactionId: Joi.string().required(),
  })
)
export type TransactionIdGeneratedMessage = InferMessage<
  typeof TransactionIdGeneratedMessage
>
