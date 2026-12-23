/**
 * @jest-environment jsdom
 */
/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { makeMockPort } from '#mocks/port'
import {
  CheckDownloadHistoryMessage,
  DownloadHistoryCheckedMessage,
} from './messages'
import { MessagePortName } from './port'
import { PortManager } from './portManager'
import { runtime } from 'webextension-polyfill'

jest.mock('webextension-polyfill', () => ({
  runtime: { connect: jest.fn() },
}))

const mockConnect = jest.mocked(runtime.connect)
const name = MessagePortName.ContentScript

const check = (tweetId: string) => CheckDownloadHistoryMessage.make({ tweetId })

const connectTo = (...ports: ReturnType<typeof makeMockPort>[]) => {
  for (const port of ports) mockConnect.mockReturnValueOnce(port)
  return new PortManager()
}

afterEach(() => mockConnect.mockReset())

it('posts the message as JSON through one port until it disconnects', () => {
  const port1 = makeMockPort(name)
  const port2 = makeMockPort(name)
  const manager = connectTo(port1, port2)

  manager.postMessage(name, check('1'))
  manager.postMessage(name, check('2'))
  port1.onDisconnect._trigger()
  manager.postMessage(name, check('3'))

  expect(mockConnect).toHaveBeenCalledTimes(2)
  expect(port1.postMessage.mock.calls).toEqual([[check('1')], [check('2')]])
  expect(port2.postMessage.mock.calls).toEqual([[check('3')]])
})

it('does not connect to register a handler', () => {
  new PortManager().on(name, DownloadHistoryCheckedMessage, jest.fn())

  expect(mockConnect).not.toHaveBeenCalled()
})

it('dispatches received messages to handlers across reconnects', async () => {
  const port1 = makeMockPort(name)
  const port2 = makeMockPort(name)
  const manager = connectTo(port1, port2)
  const handler = jest.fn()
  manager.on(name, DownloadHistoryCheckedMessage, handler)
  const checked = DownloadHistoryCheckedMessage.make({
    tweetId: '1',
    isExist: true,
  })

  manager.postMessage(name, check('1'))
  await port1.onMessage._trigger(checked)
  port1.onDisconnect._trigger()
  manager.postMessage(name, check('1'))
  await port2.onMessage._trigger(checked)

  expect(handler.mock.calls).toEqual([[checked], [checked]])
})

it('drops received messages that fail validation', async () => {
  const port = makeMockPort(name)
  const manager = connectTo(port)
  const handler = jest.fn()
  manager.on(name, DownloadHistoryCheckedMessage, handler)

  manager.postMessage(name, check('1'))
  await port.onMessage._trigger({
    action: DownloadHistoryCheckedMessage.action,
    payload: { tweetId: '1' },
  })

  expect(handler).not.toHaveBeenCalled()
})

it('returns the error instead of throwing when posting fails', () => {
  const port = makeMockPort(name)
  const error = new Error('Attempting to use a disconnected port object')
  port.postMessage.mockImplementationOnce(() => {
    throw error
  })

  expect(connectTo(port).postMessage(name, check('1'))).toBe(error)
})

describe('dedupe', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  it.each([
    {
      name: 'an identical message within the window',
      second: check('1'),
      waitMs: 299,
      posted: 1,
    },
    {
      name: 'an identical message after the window',
      second: check('1'),
      waitMs: 300,
      posted: 2,
    },
    {
      name: 'a different payload',
      second: check('2'),
      waitMs: 0,
      posted: 2,
    },
  ])('posts $posted for $name', ({ second, waitMs, posted }) => {
    const port = makeMockPort(name)
    const manager = connectTo(port)

    manager.postMessage(name, check('1'), { dedupeMs: 300 })
    jest.advanceTimersByTime(waitMs)
    manager.postMessage(name, second, { dedupeMs: 300 })

    expect(port.postMessage).toHaveBeenCalledTimes(posted)
  })

  it('does not dedupe messages posted without a window', () => {
    const port = makeMockPort(name)
    const manager = connectTo(port)

    manager.postMessage(name, check('1'))
    manager.postMessage(name, check('1'))

    expect(port.postMessage).toHaveBeenCalledTimes(2)
  })

  it('forgets posted messages on disconnect', () => {
    const port1 = makeMockPort(name)
    const port2 = makeMockPort(name)
    const manager = connectTo(port1, port2)

    manager.postMessage(name, check('1'), { dedupeMs: 300 })
    port1.onDisconnect._trigger()
    manager.postMessage(name, check('1'), { dedupeMs: 300 })

    expect(port1.postMessage).toHaveBeenCalledOnce()
    expect(port2.postMessage).toHaveBeenCalledOnce()
  })
})
