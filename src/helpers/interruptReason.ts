// SPDX-License-Identifier: MPL-2.0
import InterruptReason from '#enums/InterruptReason'
import { getText } from '#libs/i18n'

/**
 * Explains to users why the download was interrupted.
 *
 * Every text must be a literal argument of `getText`, otherwise the locale
 * extractor cannot find it.
 *
 * @returns `undefined` when there is nothing helpful to say about the reason.
 */
export const explainInterruptReason = (
  reason: Error | string
): string | undefined => {
  switch (reason) {
    case InterruptReason.FileFailed:
    case InterruptReason.FileTransientError:
    case InterruptReason.FileTooShort:
    case InterruptReason.FileHashMismatch:
    case InterruptReason.FileSameAsSource:
      return getText('The file could not be saved.', 'notification:download')
    case InterruptReason.FileAccessDenied:
      return getText(
        'No permission to save to the download folder.',
        'notification:download'
      )
    case InterruptReason.FileNoSpace:
      return getText('Not enough disk space.', 'notification:download')
    case InterruptReason.FileNameTooLong:
      return getText(
        'The filename or folder path is too long.',
        'notification:download'
      )
    case InterruptReason.FileTooLarge:
      return getText(
        'The file is too large for this drive.',
        'notification:download'
      )
    case InterruptReason.FileVirusInfected:
    case InterruptReason.FileBlocked:
    case InterruptReason.FileSecurityCheckFailed:
      return getText(
        'The file was blocked by the browser or security software.',
        'notification:download'
      )
    case InterruptReason.NetworkFailed:
    case InterruptReason.NetworkTimeout:
    case InterruptReason.NetworkDisconnected:
      return getText(
        'The network connection failed or timed out.',
        'notification:download'
      )
    case InterruptReason.NetworkInvalidRequest:
      return getText(
        'The download link is invalid or not allowed.',
        'notification:download'
      )
    case InterruptReason.ServerBadContent:
      return getText(
        'The media could not be found on the server.',
        'notification:download'
      )
    case InterruptReason.ServerUnauthorized:
    case InterruptReason.ServerForbidden:
      return getText(
        'The server denied access to the media.',
        'notification:download'
      )
    case InterruptReason.ServerCertProblem:
      return getText(
        'Could not connect to the server securely.',
        'notification:download'
      )
    case InterruptReason.NetworkServerDown:
    case InterruptReason.ServerFailed:
    case InterruptReason.ServerNoRange:
    case InterruptReason.ServerUnreachable:
    case InterruptReason.ServerContentLengthMismatch:
    case InterruptReason.ServerCrossOriginRedirect:
      return getText(
        'The server is unavailable or returned an error.',
        'notification:download'
      )
    case InterruptReason.UserShutdown:
    case InterruptReason.Crash:
      return getText(
        'The browser was closed before the download finished.',
        'notification:download'
      )
    default:
      return undefined
  }
}
