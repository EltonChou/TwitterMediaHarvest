/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/** Actions of messages between this extension's contexts. */
export const enum WebExtAction {
  // content script -> service worker
  DownloadMedia = 'download-media',
  CheckDownloadHistory = 'check-download-history',
  CaptureResponse = 'capture-response',
  TransactionIdGenerated = 'tx-id-generated',
  // service worker -> content script
  RequestTransactionId = 'request-tx-id',
  DownloadHistoryChecked = 'download-history-checked',
  /** The tweet's files were dispatched to the downloader. */
  TweetDownloadAccepted = 'tweet-download-accepted',
  TweetDownloadFailed = 'tweet-download-failed',
  /** Every browser download of the tweet finished. */
  TweetDownloadSucceeded = 'tweet-download-succeeded',
}

/** Actions of messages to other extensions. */
export const enum WebExtExternalAction {
  Aria2Download = 'aria2-download',
}
