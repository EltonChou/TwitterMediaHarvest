// SPDX-License-Identifier: MPL-2.0
import DownloadFailed from '#domain/events/DownloadFailed'
import { DownloadConfig } from '#domain/valueObjects/downloadConfig'
import { TweetInfo } from '#domain/valueObjects/tweetInfo'
import ConflictAction from '#enums/ConflictAction'
import { getNotifier } from '#infra/browserNotifier'
import { MockEventPublisher } from '#mocks/eventPublisher'
import { notifyDownloadFailed } from './notifyDownloadFailed'
import { i18n } from 'webextension-polyfill'

afterEach(() => jest.resetAllMocks())

describe('unit test for notify download failed handler', () => {
  const publisher = new MockEventPublisher()

  const makeEvent = (reason: Error | string = 'NETWORK_FAILED') =>
    new DownloadFailed({
      downloadId: 1,
      reason,
      tweetInfo: new TweetInfo({ screenName: 'name', tweetId: 'tweetId' }),
      downloadConfig: new DownloadConfig({
        conflictAction: ConflictAction.Overwrite,
        filename: '/usr/local/downloads/expect.jpg',
        saveAs: true,
        url: 'url',
      }),
    })

  it('emits notification using the event payload', async () => {
    const notifier = getNotifier()
    jest.spyOn(i18n, 'getMessage').mockImplementation(msg => msg)
    const mockNotify = jest.spyOn(notifier, 'notify')

    const handle = notifyDownloadFailed(notifier)
    await handle(makeEvent(), publisher)

    expect(mockNotify).toHaveBeenCalled()
    expect(mockNotify.mock.calls[0][0]).toBe('download_1')
  })

  const mediaInfo = 'Media in name(tweetId) download failed.'

  const expectMessage = async (reason: Error | string, message: string) => {
    const notifier = getNotifier()
    // An empty message makes `getText` fall back to the source text.
    jest.spyOn(i18n, 'getMessage').mockReturnValue('')
    const mockNotify = jest.spyOn(notifier, 'notify')

    await notifyDownloadFailed(notifier)(makeEvent(reason), publisher)

    expect(mockNotify).toHaveBeenCalledWith(
      'download_1',
      expect.objectContaining({ message })
    )
  }

  it.each([
    ['FILE_FAILED', 'The file could not be saved.'],
    ['FILE_TRANSIENT_ERROR', 'The file could not be saved.'],
    ['FILE_TOO_SHORT', 'The file could not be saved.'],
    ['FILE_HASH_MISMATCH', 'The file could not be saved.'],
    ['FILE_SAME_AS_SOURCE', 'The file could not be saved.'],
    ['FILE_ACCESS_DENIED', 'No permission to save to the download folder.'],
    ['FILE_NO_SPACE', 'Not enough disk space.'],
    ['FILE_NAME_TOO_LONG', 'The filename or folder path is too long.'],
    ['FILE_TOO_LARGE', 'The file is too large for this drive.'],
    [
      'FILE_VIRUS_INFECTED',
      'The file was blocked by the browser or security software.',
    ],
    [
      'FILE_BLOCKED',
      'The file was blocked by the browser or security software.',
    ],
    [
      'FILE_SECURITY_CHECK_FAILED',
      'The file was blocked by the browser or security software.',
    ],
    ['NETWORK_FAILED', 'The network connection failed or timed out.'],
    ['NETWORK_TIMEOUT', 'The network connection failed or timed out.'],
    ['NETWORK_DISCONNECTED', 'The network connection failed or timed out.'],
    ['NETWORK_INVALID_REQUEST', 'The download link is invalid or not allowed.'],
    ['SERVER_BAD_CONTENT', 'The media could not be found on the server.'],
    ['SERVER_UNAUTHORIZED', 'The server denied access to the media.'],
    ['SERVER_FORBIDDEN', 'The server denied access to the media.'],
    ['SERVER_CERT_PROBLEM', 'Could not connect to the server securely.'],
    ['NETWORK_SERVER_DOWN', 'The server is unavailable or returned an error.'],
    ['SERVER_FAILED', 'The server is unavailable or returned an error.'],
    ['SERVER_NO_RANGE', 'The server is unavailable or returned an error.'],
    ['SERVER_UNREACHABLE', 'The server is unavailable or returned an error.'],
    [
      'SERVER_CONTENT_LENGTH_MISMATCH',
      'The server is unavailable or returned an error.',
    ],
    [
      'SERVER_CROSS_ORIGIN_REDIRECT',
      'The server is unavailable or returned an error.',
    ],
    ['USER_SHUTDOWN', 'The browser was closed before the download finished.'],
    ['CRASH', 'The browser was closed before the download finished.'],
  ])('explains reason %s', async (reason, explanation) => {
    await expectMessage(reason, `${explanation}\n${mediaInfo}`)
  })

  it.each([
    { name: 'the missing reason', reason: 'unknown' },
    { name: 'an unlisted reason', reason: 'SOMETHING_NEW' },
    { name: 'an error', reason: new Error('NETWORK_FAILED') },
  ])('shows only the media info for $name', async ({ reason }) => {
    await expectMessage(reason, mediaInfo)
  })
})
