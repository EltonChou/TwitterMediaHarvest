/**
 * @jest-environment jsdom
 */
import { RequestTransactionIdMessage } from '#libs/webExtMessage/messages/requestTransactionId'
import { runtime } from 'webextension-polyfill'

const message = new RequestTransactionIdMessage({
  method: 'GET',
  path: '/graphql/query/TweetDetail',
}).toObject()

let request: ListenerOf<typeof runtime.onMessage>

beforeAll(async () => {
  const register = jest.spyOn(runtime.onMessage, 'addListener')
  await import('./generateTxId')
  request = register.mock.calls[0][0]
})

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

const reply = (uuid: string) =>
  document.dispatchEvent(
    new CustomEvent('mh:tx-id:response', { detail: { uuid, value: uuid } })
  )

it('releases the download when no page script answers', async () => {
  const result = request(message, {}, jest.fn())
  jest.advanceTimersByTime(2000)
  await expect(result).resolves.toMatchObject({ status: 'error' })
})

it('forwards only the matching reply and cancels the timeout', async () => {
  let uuid = ''
  document.addEventListener(
    'mh:tx-id:request',
    e => {
      uuid = e.detail.uuid
    },
    { once: true }
  )
  const result = request(message, {}, jest.fn())
  reply('other')
  reply(uuid)
  await expect(result).resolves.toEqual({
    status: 'ok',
    payload: { transactionId: uuid },
  })
  expect(jest.getTimerCount()).toBe(0)
})

it('does not keep unrelated message channels open', () => {
  expect(request({ action: 'other' }, {}, jest.fn())).toBeUndefined()
})
