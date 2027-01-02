// SPDX-License-Identifier: MPL-2.0
import DownloadFailedNotificationRetryButtonClicked from '#domain/events/DownloadFailedNotificationRetryButtonClicked'
import { getEventPublisher } from '#infra/eventPublisher'
import { MockDownloadRecordRepo } from '#mocks/repositories/downloadRecord'
import { MockDownloadSettingsRepository } from '#mocks/repositories/downloadSettings'
import { MockDownloadMediaFile } from '#mocks/useCases/downloadMediaFile'
import { toSuccessResult } from '#utils/result'
import { generateDownloadRecord } from '#utils/test/downloadRecord'
import { retryFailedDownload } from './retryFailedDownload'

test('hanlder to retry failed download', async () => {
  const downloadSettingsRepo = new MockDownloadSettingsRepository()
  const downloadRecordRepo = new MockDownloadRecordRepo()
  const downloadMediaFile = new MockDownloadMediaFile()
  const downloaderBuilder = () => downloadMediaFile
  const publisher = getEventPublisher()

  const handle = retryFailedDownload(
    downloadSettingsRepo,
    downloadRecordRepo,
    downloaderBuilder
  )

  jest.spyOn(downloadSettingsRepo, 'get').mockResolvedValueOnce({
    askWhereToSave: false,
    enableAria2: false,
    aggressiveMode: false,
  })

  jest
    .spyOn(downloadRecordRepo, 'getById')
    .mockResolvedValueOnce(toSuccessResult(generateDownloadRecord()))

  const mockDownload = jest
    .spyOn(downloadMediaFile, 'process')
    .mockImplementation(jest.fn())

  const event = new DownloadFailedNotificationRetryButtonClicked(1)
  await handle(event, publisher)
  expect(mockDownload).toHaveBeenCalled()
  mockDownload.mockClear()
})

test('retried download records its config under the original tweet', async () => {
  const downloadSettingsRepo = new MockDownloadSettingsRepository()
  const downloadRecordRepo = new MockDownloadRecordRepo()
  const downloadMediaFile = new MockDownloadMediaFile()
  const failedRecord = generateDownloadRecord()

  jest.spyOn(downloadSettingsRepo, 'get').mockResolvedValueOnce({
    askWhereToSave: false,
    enableAria2: false,
    aggressiveMode: false,
  })
  jest
    .spyOn(downloadRecordRepo, 'getById')
    .mockResolvedValueOnce(toSuccessResult(failedRecord))
  const recordSave = jest
    .spyOn(downloadRecordRepo, 'save')
    .mockResolvedValueOnce(undefined)
  const { tweetInfo, downloadConfig } = failedRecord.mapBy(props => props)
  jest
    .spyOn(downloadMediaFile, 'process')
    .mockImplementation(async ({ recordConfig }) => {
      await recordConfig?.(99, downloadConfig)
    })

  await retryFailedDownload(
    downloadSettingsRepo,
    downloadRecordRepo,
    () => downloadMediaFile
  )(new DownloadFailedNotificationRetryButtonClicked(1), getEventPublisher())

  const [[record]] = recordSave.mock.calls
  expect(record.mapBy(props => [props.downloadId, props.tweetInfo])).toEqual([
    99,
    tweetInfo,
  ])
})
