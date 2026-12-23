/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import {
  DownloadMediaMessage,
  TweetDownloadAcceptedMessage,
  TweetDownloadFailedMessage,
} from '#libs/webExtMessage'
import { MessagePortName } from '#libs/webExtMessage/port'
import { makeMockPort } from '#mocks/port'
import {
  DownloadTweetMedia,
  type InfraProvider,
} from '../../applicationUseCases/downloadTweetMedia'
import downloadMessageHandler from './downloadMediaHandler'

jest.mock('../../applicationUseCases/downloadTweetMedia')

const tweetId = '1'
const message = DownloadMediaMessage.make({ tweetId, screenName: 'alice' })

const setup = () => {
  const ctx = {
    port: makeMockPort(MessagePortName.ContentScript),
    broadcast: jest.fn(),
  }
  const handle = downloadMessageHandler({} as InfraProvider)
  const [process] = jest
    .mocked(DownloadTweetMedia)
    .mock.instances.map(instance => jest.mocked(instance.process))
  return { ctx, handle, process }
}

afterEach(() => jest.clearAllMocks())

it.each([
  {
    name: 'accepted when the download is dispatched',
    isOk: true,
    expected: TweetDownloadAcceptedMessage.make({ tweetId }),
  },
  {
    name: 'failed when the download is not dispatched',
    isOk: false,
    expected: TweetDownloadFailedMessage.make({
      tweetId,
      reason: 'Failed to complete download task.',
    }),
  },
])('broadcasts $name', async ({ isOk, expected }) => {
  const { ctx, handle, process } = setup()
  process.mockResolvedValue(isOk)

  await handle(message, ctx)

  expect(ctx.broadcast).toHaveBeenCalledExactlyOnceWith(expected)
})

it('broadcasts failed and rethrows when the download throws', async () => {
  const { ctx, handle, process } = setup()
  const error = new Error('boom')
  process.mockRejectedValue(error)

  await expect(handle(message, ctx)).rejects.toBe(error)
  expect(ctx.broadcast).toHaveBeenCalledExactlyOnceWith(
    TweetDownloadFailedMessage.make({ tweetId, reason: 'boom' })
  )
})
