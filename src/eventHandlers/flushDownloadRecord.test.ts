// SPDX-License-Identifier: MPL-2.0
import BrowserDownloadDispatched from '#domain/events/BrowserDownloadDispatched'
import { MockEventPublisher } from '#mocks/eventPublisher'
import { generateDownloadConfig } from '#utils/test/downloadConfig'
import { generateTweetInfo } from '#utils/test/tweetInfo'
import { flushDownloadRecord } from './flushDownloadRecord'

it('flushes the record of the dispatched download', async () => {
  const repo = { flush: jest.fn().mockResolvedValue(undefined) }
  const event = new BrowserDownloadDispatched({
    id: 5,
    config: generateDownloadConfig(),
    tweetInfo: generateTweetInfo(),
  })

  await flushDownloadRecord(repo)(event, new MockEventPublisher())

  expect(repo.flush).toHaveBeenCalledWith(5)
})
