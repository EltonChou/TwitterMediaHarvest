/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { contentScriptBus } from '#libs/contentScriptBus'
import {
  DownloadHistoryCheckedMessage,
  MessagePortName,
  TweetDownloadAcceptedMessage,
  TweetDownloadFailedMessage,
  TweetDownloadSucceededMessage,
  getPortManager,
} from '#libs/webExtMessage'
import { makeMockPort } from '#mocks/port'
// Registers its port handlers on import.
import './downloadStatus'
import { runtime } from 'webextension-polyfill'

jest.mock('./utils/button', () => ({ initButtonListeners: jest.fn() }))
jest.mock('webextension-polyfill', () => ({ runtime: { connect: jest.fn() } }))

const tweetId = '123'
const port = makeMockPort(MessagePortName.ContentScript)
jest.mocked(runtime.connect).mockReturnValue(port)
// Handlers receive messages once the port is connected.
getPortManager().postMessage(
  MessagePortName.ContentScript,
  TweetDownloadSucceededMessage.make({ tweetId })
)

it.each([
  {
    name: 'tweet download accepted',
    message: TweetDownloadAcceptedMessage.make({ tweetId }),
    event: 'mh:download:is-accepted',
  },
  {
    name: 'tweet download succeeded',
    message: TweetDownloadSucceededMessage.make({ tweetId }),
    event: 'mh:download:is-succeeded',
  },
  {
    name: 'tweet download failed',
    message: TweetDownloadFailedMessage.make({ tweetId, reason: 'failed' }),
    event: 'mh:download:is-failed',
  },
  {
    name: 'history isExist=true',
    message: DownloadHistoryCheckedMessage.make({ tweetId, isExist: true }),
    event: 'mh:download:has-downloaded',
  },
  {
    name: 'history isExist=false',
    message: DownloadHistoryCheckedMessage.make({ tweetId, isExist: false }),
    event: undefined,
  },
  {
    name: 'a message without tweetId',
    message: { action: TweetDownloadSucceededMessage.action, payload: {} },
    event: undefined,
  },
])('$name dispatches $event', async ({ message, event }) => {
  const dispatch = jest.spyOn(contentScriptBus, 'dispatchEvent')

  await port.onMessage._trigger(message)

  expect(dispatch.mock.calls.map(([ev]) => ev.type)).toEqual(
    event ? [event] : []
  )
  if (event)
    expect((dispatch.mock.calls[0][0] as CustomEvent).detail).toEqual({
      tweetId,
    })
  dispatch.mockRestore()
})
