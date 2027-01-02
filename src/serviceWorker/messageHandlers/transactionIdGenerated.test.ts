// SPDX-License-Identifier: MPL-2.0
import { XTransactionId } from '#domain/valueObjects/xTransactionId'
import { TransactionIdGeneratedMessage } from '#libs/webExtMessage'
import { MessagePortName } from '#libs/webExtMessage/port'
import { makeMockPort } from '#mocks/port'
import transactionIdGeneratedHandler from './transactionIdGenerated'

it('saves the generated transaction id to the cache', async () => {
  const xTransactionIdCache = {
    get: jest.fn(),
    save: jest.fn().mockResolvedValue(undefined),
    saveAll: jest.fn(),
    clean: jest.fn(),
  }
  const ctx = {
    port: makeMockPort(MessagePortName.ContentScript),
    broadcast: jest.fn(),
  }

  await transactionIdGeneratedHandler({ xTransactionIdCache })(
    TransactionIdGeneratedMessage.make({
      path: '/api/endpoint',
      method: 'GET',
      transactionId: 'tx-abc',
    }),
    ctx
  )

  const [[saved]] = xTransactionIdCache.save.mock.calls
  expect(saved).toBeInstanceOf(XTransactionId)
  expect(saved.mapBy((props: object) => props)).toEqual({
    method: 'GET',
    path: '/api/endpoint',
    value: 'tx-abc',
  })
  expect(ctx.broadcast).not.toHaveBeenCalled()
  expect(ctx.port.postMessage).not.toHaveBeenCalled()
})
