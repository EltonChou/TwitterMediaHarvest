/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { contentScriptBus } from '#libs/contentScriptBus'
import {
  CheckDownloadHistoryMessage,
  DownloadTweetMediaMessage,
  MessagePortName,
  getPortManager,
  makeTweetDownloadSucceededNotice,
} from '#libs/webExtMessage'
import { makeMockPort } from '#mocks/port'
// Registers its port listener on import.
import './downloadStatus'

jest.mock('./utils/button', () => ({ initButtonListeners: jest.fn() }))

jest.mock('#libs/webExtMessage', () => {
  const manager = {
    addMessageListener: jest.fn(),
    postMessage: jest.fn(),
    getPort: jest.fn(),
  }
  return {
    ...jest.requireActual('#libs/webExtMessage'),
    getPortManager: () => manager,
  }
})

const tweetId = '123'
const download = new DownloadTweetMediaMessage({ tweetId, screenName: 'alice' })
const history = new CheckDownloadHistoryMessage({ tweetId })

const [[, handleDownloadStatus]] = jest.mocked(
  getPortManager().addMessageListener
).mock.calls

it.each([
  {
    name: 'download ok',
    msg: download.makeResponse(true),
    event: 'mh:download:is-accepted',
  },
  {
    name: 'tweet download succeeded',
    msg: makeTweetDownloadSucceededNotice(tweetId),
    event: 'mh:download:is-succeeded',
  },
  {
    name: 'download error',
    msg: download.makeResponse(false, 'failed'),
    event: 'mh:download:is-failed',
  },
  {
    name: 'history isExist=true',
    msg: history.makeResponse(true, { isExist: true }),
    event: 'mh:download:has-downloaded',
  },
  {
    name: 'history isExist=false',
    msg: history.makeResponse(true, { isExist: false }),
    event: undefined,
  },
])('$name dispatches $event', ({ msg, event }) => {
  const dispatch = jest.spyOn(contentScriptBus, 'dispatchEvent')

  handleDownloadStatus(msg, makeMockPort(MessagePortName.ContentScript))

  expect(dispatch.mock.calls.map(([ev]) => ev.type)).toEqual(
    event ? [event] : []
  )
  if (event)
    expect((dispatch.mock.calls[0][0] as CustomEvent).detail).toEqual({
      tweetId,
    })
  dispatch.mockRestore()
})
