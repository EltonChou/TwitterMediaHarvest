// SPDX-License-Identifier: MPL-2.0
import { ValueObject } from './base'

type XTransactionIdProps = {
  method: string
  value: string
  path: string
}

export class XTransactionId extends ValueObject<XTransactionIdProps> {}
