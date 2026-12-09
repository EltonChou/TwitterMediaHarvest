import { MessagePortName, getPortManager } from '#libs/webExtMessage'
import { RequestTransactionIdMessage } from '#libs/webExtMessage/messages/requestTransactionId'
import { isErrorResult } from '#utils/result'
import { makePageScriptSharedObject } from './utils/runtime'

const portManager = getPortManager()

document.addEventListener(
  'mh:tx-id:response',
  function responseTxId(ev: CustomEvent<MediaHarvest.TxIdResponseDetail>) {
    const { path, method, value } = ev.detail
    const txMessage = new RequestTransactionIdMessage({ path, method })
    portManager.postMessage(
      MessagePortName.ContentScript,
      txMessage.makeResponse(true, { transactionId: value })
    )
  }
)

const requestTxId = (message: unknown) => {
  const messageResult = RequestTransactionIdMessage.validate(message)
  if (isErrorResult(messageResult)) return

  const { method, path } = messageResult.value.payload
  document.dispatchEvent(
    new CustomEvent<MediaHarvest.TxIdRequestDetail>('mh:tx-id:request', {
      detail: makePageScriptSharedObject({ method, path }),
    })
  )
}

portManager.addMessageListener(MessagePortName.ContentScript, requestTxId)
