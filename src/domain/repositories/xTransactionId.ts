// SPDX-License-Identifier: MPL-2.0
import type { XTransactionId } from '#domain/valueObjects/xTransactionId'
import { ICache } from './cache'

export type TransactionIdKey = [path: string, method: string]
export type IXTransactionIdCache = ICache<XTransactionId, TransactionIdKey>
