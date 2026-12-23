/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { ICache } from '#domain/repositories/cache'
import { XTransactionId } from '#domain/valueObjects/xTransactionId'
import type { TransactionIdGeneratedMessage } from '#libs/webExtMessage'
import type { RouteHandler } from '../messageRouter'

export type TransactionIdGeneratedInfra = {
  xTransactionIdCache: ICache<XTransactionId, [path: string, method: string]>
}

/**
 * Saves a transaction id a content script generated on request. Saving
 * unblocks any `get()` waiting on the same key.
 */
const transactionIdGeneratedHandler =
  (
    infra: TransactionIdGeneratedInfra
  ): RouteHandler<TransactionIdGeneratedMessage> =>
  async ({ payload: { method, path, transactionId } }) => {
    await infra.xTransactionIdCache.save(
      new XTransactionId({ method, path, value: transactionId })
    )
  }

export default transactionIdGeneratedHandler
