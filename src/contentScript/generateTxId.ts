import { RequestTransactionIdMessage } from '#libs/webExtMessage/messages/requestTransactionId'
import { isErrorResult } from '#utils/result'
import { makePageScriptSharedObject } from './utils/runtime'
import { runtime } from 'webextension-polyfill'

// The page may have no transaction ID generator. Native fetch can continue
// without the optional header once we answer the worker.
const TX_ID_TIMEOUT_MS = 1000

runtime.onMessage.addListener((message: unknown) => {
  const result = RequestTransactionIdMessage.validate(message)
  if (isErrorResult(result)) return

  const request = result.value
  return new Promise(resolve => {
    const uuid = self.crypto.randomUUID()
    const controller = new AbortController()
    const timeout = setTimeout(() => {
      controller.abort()
      resolve(request.makeResponse(false, 'Transaction ID unavailable'))
    }, TX_ID_TIMEOUT_MS)

    document.addEventListener(
      'mh:tx-id:response',
      ({ detail }) => {
        if (detail.uuid !== uuid) return
        clearTimeout(timeout)
        controller.abort()
        resolve(request.makeResponse(true, { transactionId: detail.value }))
      },
      { signal: controller.signal }
    )

    document.dispatchEvent(
      new CustomEvent<MediaHarvest.TxIdRequestDetail>('mh:tx-id:request', {
        detail: makePageScriptSharedObject({ uuid, ...request.payload }),
      })
    )
  })
})
