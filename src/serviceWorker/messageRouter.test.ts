/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import {
  CheckDownloadHistoryMessage,
  DownloadHistoryCheckedMessage,
  DownloadMediaMessage,
} from '#libs/webExtMessage'
import { MessagePortName } from '#libs/webExtMessage/port'
import { makeMockPort } from '#mocks/port'
import { MessageRouter } from './messageRouter'

const setup = () => {
  const broadcast = jest.fn()
  const check = jest.fn()
  const download = jest.fn()
  const router = new MessageRouter(broadcast)
    .route(CheckDownloadHistoryMessage, check)
    .route(DownloadMediaMessage, download)
  return { router, broadcast, check, download }
}

it('passes the message, its port and broadcast to the matching route', async () => {
  const { router, broadcast, check, download } = setup()
  const port = makeMockPort(MessagePortName.ContentScript)
  const message = CheckDownloadHistoryMessage.make({ tweetId: '1' })

  await router.handle(message, port)

  expect(check).toHaveBeenCalledExactlyOnceWith(message, { port, broadcast })
  expect(download).not.toHaveBeenCalled()
})

it.each([
  {
    name: 'a message without route',
    message: DownloadHistoryCheckedMessage.make({
      tweetId: '1',
      isExist: true,
    }),
  },
  {
    name: 'an invalid message',
    message: { action: CheckDownloadHistoryMessage.action, payload: {} },
  },
  { name: 'a non-message', message: { kappa: 'keepo' } },
])('ignores $name without posting anything', async ({ message }) => {
  const { router, broadcast, check, download } = setup()
  const port = makeMockPort(MessagePortName.ContentScript)

  await router.handle(message, port)

  expect(check).not.toHaveBeenCalled()
  expect(download).not.toHaveBeenCalled()
  expect(broadcast).not.toHaveBeenCalled()
  expect(port.postMessage).not.toHaveBeenCalled()
})

it('routes messages from extension pages too', async () => {
  const { router, download } = setup()
  const port = makeMockPort(MessagePortName.ExtensionPage)
  const message = DownloadMediaMessage.make({ tweetId: '1', screenName: 'a' })

  await router.handle(message, port)

  expect(download).toHaveBeenCalledOnce()
})
