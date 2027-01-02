// SPDX-License-Identifier: MPL-2.0
import Aria2DownloadIsDispatched from '#domain/events/Aria2DownloadIsDispatched'
import { DownloadTarget } from '#domain/valueObjects/downloadTarget'
import { generateTweetInfo } from '#utils/test/tweetInfo'
import { Aria2DownloadMediaFile } from './aria2DownloadMediaFile'
import { runtime } from 'webextension-polyfill'

afterEach(() => {
  jest.clearAllMocks()
  jest.restoreAllMocks()
})

it.each([
  {
    name: 'dispatches the download when the aria2 extension receives it',
    send: () => Promise.resolve(),
    isOk: true,
    eventCount: 1,
  },
  {
    name: 'fails when the aria2 extension cannot be reached',
    send: () => Promise.reject(new Error('Could not establish connection')),
    isOk: false,
    eventCount: 0,
  },
])('$name', async ({ send, isOk, eventCount }) => {
  const mockSendMessage = jest
    .spyOn(runtime, 'sendMessage')
    .mockImplementationOnce(send)

  const useCase = new Aria2DownloadMediaFile(generateTweetInfo())
  await useCase.process({
    target: new DownloadTarget({
      filename: 'filename',
      url: 'https://foo.bar',
    }),
  })

  expect(mockSendMessage).toHaveBeenCalledOnce()
  expect(useCase.isOk).toBe(isOk)
  expect(useCase.events).toHaveLength(eventCount)
  if (eventCount)
    expect(useCase.events[0]).toBeInstanceOf(Aria2DownloadIsDispatched)
})
