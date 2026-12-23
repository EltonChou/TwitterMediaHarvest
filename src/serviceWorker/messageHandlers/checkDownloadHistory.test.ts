/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import {
  CheckDownloadHistoryMessage,
  DownloadHistoryCheckedMessage,
} from '#libs/webExtMessage'
import { MessagePortName } from '#libs/webExtMessage/port'
import { makeMockPort } from '#mocks/port'
import { MockDownloadHistoryRepository } from '#mocks/repositories/downloadHistory'
import { CheckMediaTweetHasBeenDownloaded } from '../../applicationUseCases/checkMediaTweetHasBeenDownloaded'
import checkDownloadHistoryHandler from './checkDownloadHistory'

jest.mock('../../applicationUseCases/checkMediaTweetHasBeenDownloaded')

afterEach(() => jest.clearAllMocks())

it.each([
  { name: 'downloaded', isExist: true },
  { name: 'not downloaded', isExist: false },
])('broadcasts a $name tweet to every content script', async ({ isExist }) => {
  const ctx = {
    port: makeMockPort(MessagePortName.ContentScript),
    broadcast: jest.fn(),
  }
  const handle = checkDownloadHistoryHandler({
    downloadHistoryRepo: new MockDownloadHistoryRepository(),
  })
  const [useCase] = jest.mocked(CheckMediaTweetHasBeenDownloaded).mock.instances
  jest.mocked(useCase.process).mockResolvedValue(isExist)

  await handle(CheckDownloadHistoryMessage.make({ tweetId: '1' }), ctx)

  expect(ctx.broadcast).toHaveBeenCalledExactlyOnceWith(
    DownloadHistoryCheckedMessage.make({ tweetId: '1', isExist })
  )
  expect(ctx.port.postMessage).not.toHaveBeenCalled()
})
