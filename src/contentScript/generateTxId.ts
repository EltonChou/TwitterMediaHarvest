import { RequestTransactionIdMessage } from '#libs/webExtMessage/messages/requestTransactionId'
import { isErrorResult } from '#utils/result'
import { makePageScriptSharedObject } from './utils/runtime'
import { Runtime, runtime } from 'webextension-polyfill'

const requestTxId: ListenerOf<Runtime.Static['onMessage']> = (
  message,
  _sender,
  sendResponse
) => {
  const messageResult = RequestTransactionIdMessage.validate(message)
  if (isErrorResult(messageResult)) return true

  const txIdMessage = messageResult.value
  const uuid = self.crypto.randomUUID()
  const controller = new AbortController()
  document.addEventListener(
    'mh:tx-id:response',
    function responseTxId(ev) {
      const { uuid: respUUID, value } = ev.detail
      if (respUUID !== uuid) return

      sendResponse(txIdMessage.makeResponse(true, { transactionId: value }))
      controller.abort()
    },
    { signal: controller.signal }
  )

  const { method, path } = txIdMessage.payload
  document.dispatchEvent(
    new CustomEvent<MediaHarvest.TxIdRequestDetail>('mh:tx-id:request', {
      detail: makePageScriptSharedObject({
        uuid,
        method,
        path,
      }),
    })
  )

  return true
}

runtime.onMessage.addListener(requestTxId)
