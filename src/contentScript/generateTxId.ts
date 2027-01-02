// SPDX-License-Identifier: MPL-2.0
import {
  MessagePortName,
  RequestTransactionIdMessage,
  TransactionIdGeneratedMessage,
  getPortManager,
} from '#libs/webExtMessage'
import { makePageScriptSharedObject } from './utils/runtime'

const portManager = getPortManager()

document.addEventListener(
  'mh:tx-id:response',
  function responseTxId(ev: CustomEvent<MediaHarvest.TxIdResponseDetail>) {
    const { path, method, value } = ev.detail
    portManager.postMessage(
      MessagePortName.ContentScript,
      TransactionIdGeneratedMessage.make({ path, method, transactionId: value })
    )
  }
)

portManager.on(
  MessagePortName.ContentScript,
  RequestTransactionIdMessage,
  ({ payload: { method, path } }) => {
    document.dispatchEvent(
      new CustomEvent<MediaHarvest.TxIdRequestDetail>('mh:tx-id:request', {
        detail: makePageScriptSharedObject({ method, path }),
      })
    )
  }
)
