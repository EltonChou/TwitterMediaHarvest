/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { TimeHelper, sleep } from '#helpers/time'
import {
  CheckDownloadHistoryMessage,
  DownloadTweetMediaMessage,
  makeErrorResponse,
  sendMessage,
} from '#libs/webExtMessage'
import { getTweetInfoFromArticleChildElement } from './article'

const DOWNLOAD_REQUEST_TIMEOUT = TimeHelper.second(30)

type ButtonElement = HTMLElement

export const enum ButtonStatus {
  Downloading = 'downloading',
  Success = 'success',
  Error = 'error',
  Downloaded = 'downloaded',
}

const cleanButtonStatus = (button: HTMLElement) => {
  button.classList.remove(
    ButtonStatus.Downloading,
    ButtonStatus.Success,
    ButtonStatus.Error,
    ButtonStatus.Downloaded
  )
  return button
}

const setButtonStatus = (status: ButtonStatus) => (button: ButtonElement) => {
  cleanButtonStatus(button)
  button.classList.add(status)
  return button
}

const isDownloadingButton = (button: ButtonElement) =>
  button.classList.contains(ButtonStatus.Downloading)

const isSuccessButton = (button: ButtonElement) =>
  button.classList.contains(ButtonStatus.Success)

const isErrorButton = (button: ButtonElement) =>
  button.classList.contains(ButtonStatus.Error)

const isDownloadedButton = (button: ButtonElement) =>
  button.classList.contains(ButtonStatus.Downloaded)

/** Downloading, or holding a result the history check must not overwrite. */
const hasDownloadResult = (button: ButtonElement) =>
  isDownloadingButton(button) ||
  isSuccessButton(button) ||
  isErrorButton(button) ||
  isDownloadedButton(button)

const buttonClickHandler = async (e: MouseEvent) => {
  e.stopImmediatePropagation()
  const target = e.target
  if (!(target instanceof Element)) return

  const button = target.closest<HTMLElement>('.harvester')
  if (!button) return
  if (isDownloadingButton(button)) return

  setButtonStatus(ButtonStatus.Downloading)(button)
  const { value, error } = getTweetInfoFromArticleChildElement(button)
  if (error) {
    // eslint-disable-next-line no-console
    console.error(error)
    return setButtonStatus(ButtonStatus.Error)(button)
  }
  const message = new DownloadTweetMediaMessage(value.mapBy(props => props))
  Promise.race([
    sendMessage(message),
    sleep(DOWNLOAD_REQUEST_TIMEOUT).then(() =>
      makeErrorResponse('Download request timed out')
    ),
  ])
    .then(response => {
      setButtonStatus(
        response?.status === 'ok' ? ButtonStatus.Success : ButtonStatus.Error
      )(button)
    })
    .catch(() => setButtonStatus(ButtonStatus.Error)(button))
}

export const makeButtonListener = <T extends ButtonElement>(button: T): T => {
  button.addEventListener('click', buttonClickHandler)
  return button
}

/**
 * Syncs an idle button with the download history of its tweet.
 *
 * Only an idle button (no status class) is changed:
 * - history has the tweet → `downloaded`
 * - history has no record → stays idle
 *
 * A button that is `downloading`, or already shows `success`, `error` or
 * `downloaded`, keeps its status: no request is sent, and a reply that arrives
 * after the user clicked download is ignored.
 *
 * Runs in the background and returns the button at once. Missing tweet info,
 * an error response or a failed request leave the status unchanged.
 *
 * Use {@link recheckButtonStatus} for a button reused across tweets.
 *
 * @see ./docs/button-state.md for the full state diagram.
 */
export const checkButtonStatus = <T extends ButtonElement>(button: T): T => {
  if (hasDownloadResult(button)) return button

  const { value, error } = getTweetInfoFromArticleChildElement(button)
  if (error) return button

  const message = new CheckDownloadHistoryMessage({ tweetId: value.tweetId })
  sendMessage(message)
    .then(resp => {
      if (resp.status === 'error') return button
      if (hasDownloadResult(button)) return button
      if (resp.payload.isExist)
        return setButtonStatus(ButtonStatus.Downloaded)(button)
      if (!resp.payload.isExist) return cleanButtonStatus(button)
      return button
    })
    .catch(() => void 0)

  return button
}

/**
 * For a button reused across tweets (photo mode): drops the previous tweet's
 * result before checking, but never a pending download.
 */
export const recheckButtonStatus = <T extends ButtonElement>(button: T): T => {
  if (isDownloadingButton(button)) return button
  return checkButtonStatus(cleanButtonStatus(button))
}
