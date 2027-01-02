// SPDX-License-Identifier: MPL-2.0
import BrowserDownloadDispatchFailed from '#domain/events/BrowserDownloadDispatchFailed'
import BrowserDownloadDispatched from '#domain/events/BrowserDownloadDispatched'
import { DownloadConfig } from '#domain/valueObjects/downloadConfig'
import { DownloadTarget } from '#domain/valueObjects/downloadTarget'
import { TweetInfo } from '#domain/valueObjects/tweetInfo'
import { BrowserDownloadMediaFile } from './browserDownloadMediaFile'
import { faker } from '@faker-js/faker/locale/en'
import { downloads } from 'webextension-polyfill'

const generateDownloadTarget = () =>
  new DownloadTarget({
    filename: faker.system.fileName(),
    url: faker.internet.url(),
  })

afterEach(() => jest.resetAllMocks())

it('can download target file and emit browser download event', async () => {
  const mockDownload = jest.spyOn(downloads, 'download').mockResolvedValue(1)
  const tweetInfo = new TweetInfo({
    screenName: 'someone',
    tweetId: '1145141919810',
  })
  const useCase = new BrowserDownloadMediaFile(tweetInfo, false)

  const targets = faker.helpers.multiple(generateDownloadTarget, {
    count: faker.number.int({ min: 1, max: 20 }),
  })

  await Promise.all(targets.map(target => useCase.process({ target })))

  expect(mockDownload).toHaveBeenCalledTimes(targets.length)
  expect(useCase.events.length).toBe(targets.length)
  expect(
    useCase.events.every(event => event instanceof BrowserDownloadDispatched)
  ).toBeTruthy()
})

it('can emit internal error event when the browser download api has error', async () => {
  const mockDownload = jest
    .spyOn(downloads, 'download')
    .mockResolvedValue(undefined as unknown as number)
  const tweetInfo = new TweetInfo({
    screenName: 'someone',
    tweetId: '1145141919810',
  })
  const useCase = new BrowserDownloadMediaFile(tweetInfo, false)

  const targets = faker.helpers.multiple(generateDownloadTarget, {
    count: faker.number.int({ min: 1, max: 20 }),
  })

  await Promise.all(targets.map(target => useCase.process({ target })))

  expect(mockDownload).toHaveBeenCalledTimes(targets.length)
  expect(useCase.events.length).toBe(targets.length)
  expect(
    useCase.events.every(
      event => event instanceof BrowserDownloadDispatchFailed
    )
  ).toBeTruthy()
})

describe('recordConfig', () => {
  const tweetInfo = new TweetInfo({
    screenName: 'someone',
    tweetId: '1145141919810',
  })

  it.each([
    { name: 'the browser starts the download', downloadId: 7, recorded: true },
    {
      name: 'the browser refuses the download',
      downloadId: undefined,
      recorded: false,
    },
  ])('records the config only when $name', async ({ downloadId, recorded }) => {
    jest
      .spyOn(downloads, 'download')
      .mockResolvedValue(downloadId as unknown as number)
    const recordConfig = jest.fn().mockResolvedValue(undefined)
    const useCase = new BrowserDownloadMediaFile(tweetInfo, false)
    const target = generateDownloadTarget()

    await useCase.process({ target, recordConfig })

    expect(recordConfig.mock.calls.map(([id]) => id)).toEqual(
      recorded ? [downloadId] : []
    )
    if (recorded)
      expect(recordConfig.mock.calls[0][1]).toBeInstanceOf(DownloadConfig)
  })
})
