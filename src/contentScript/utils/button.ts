/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { TimeHelper } from '#helpers/time'
import { contentScriptBus } from '#libs/contentScriptBus'
import {
  CheckDownloadHistoryMessage,
  DownloadMediaMessage,
  MessagePortName,
  getPortManager,
} from '#libs/webExtMessage'
import { getTweetInfoFromArticleChildElement } from './article'

type ButtonElement = HTMLElement

export const enum ButtonStatus {
  Downloading = 'downloading',
  /** The download request was accepted: its files were dispatched. */
  Accepted = 'accepted',
  /** Every file of the tweet finished downloading. */
  Success = 'success',
  Error = 'error',
  Downloaded = 'downloaded',
  /** No download result within the timeout; a late result still resolves it. */
  Timeout = 'timeout',
}

const cleanButtonStatus = (button: HTMLElement) => {
  button.classList.remove(
    ButtonStatus.Downloading,
    ButtonStatus.Accepted,
    ButtonStatus.Success,
    ButtonStatus.Error,
    ButtonStatus.Downloaded,
    ButtonStatus.Timeout
  )
  return button
}

const setButtonStatus = (status: ButtonStatus) => (button: ButtonElement) => {
  cleanButtonStatus(button)
  button.classList.add(status)
  return button
}

const setButtonError = setButtonStatus(ButtonStatus.Error)
const setButtonSuccess = setButtonStatus(ButtonStatus.Success)
const setButtonDownloading = setButtonStatus(ButtonStatus.Downloading)
const setButtonDownloaded = setButtonStatus(ButtonStatus.Downloaded)
const setButtonTimeout = setButtonStatus(ButtonStatus.Timeout)
const setButtonAccepted = setButtonStatus(ButtonStatus.Accepted)

const isDownloadingButton = (button: ButtonElement) =>
  button.classList.contains(ButtonStatus.Downloading)

const isSuccessButton = (button: ButtonElement) =>
  button.classList.contains(ButtonStatus.Success)

const isErrorButton = (button: ButtonElement) =>
  button.classList.contains(ButtonStatus.Error)

const isDownloadedButton = (button: ButtonElement) =>
  button.classList.contains(ButtonStatus.Downloaded)

const isTimeoutButton = (button: ButtonElement) =>
  button.classList.contains(ButtonStatus.Timeout)

const isAcceptedButton = (button: ButtonElement) =>
  button.classList.contains(ButtonStatus.Accepted)

/** Waiting for the download reply: still downloading, or timed out. */
const isAwaitingReplyButton = (button: ButtonElement) =>
  isDownloadingButton(button) || isTimeoutButton(button)

/** Waiting for the download to finish: awaiting the reply, or accepted. */
const isAwaitingResultButton = (button: ButtonElement) =>
  isAwaitingReplyButton(button) || isAcceptedButton(button)

const isIdleButton = (button: ButtonElement) =>
  !isDownloadingButton(button) &&
  !isAcceptedButton(button) &&
  !isSuccessButton(button) &&
  !isErrorButton(button) &&
  !isDownloadedButton(button) &&
  !isTimeoutButton(button)

export const { registerButton, getButtons, getButtonRegistry } = (() => {
  const registry = new Map<string, Set<ButtonElement>>()
  const tweetIdOf = new WeakMap<ButtonElement, string>()
  return {
    /** A button belongs to one tweet: re-registering moves it (photo mode reuses buttons). */
    registerButton(tweetId: string, button: ButtonElement): void {
      const previousTweetId = tweetIdOf.get(button)
      if (previousTweetId !== undefined && previousTweetId !== tweetId)
        registry.get(previousTweetId)?.delete(button)
      tweetIdOf.set(button, tweetId)

      let buttons = registry.get(tweetId)
      if (!buttons) {
        buttons = new Set()
        registry.set(tweetId, buttons)
      }
      buttons.add(button)
    },
    /** Also drops buttons that were removed from the page. */
    getButtons(tweetId: string): ReadonlySet<ButtonElement> {
      const buttons = registry.get(tweetId)
      if (!buttons) return new Set()
      // ponytail: prunes only on lookup; tweets that never get an event keep their removed buttons
      for (const button of buttons)
        if (!button.isConnected) buttons.delete(button)
      if (buttons.size === 0) registry.delete(tweetId)
      return buttons
    },
    getButtonRegistry(): ReadonlyMap<string, ReadonlySet<ButtonElement>> {
      return registry
    },
  }
})()

const DOWNLOAD_TIMEOUT = TimeHelper.second(30)

/** Every button of a tweet checks its history as it renders; check once. */
const CHECK_HISTORY_DEDUPE_MS = 300

/** One timer per button, so an earlier click cannot time out a later download. */
const downloadTimers = new WeakMap<
  ButtonElement,
  ReturnType<typeof setTimeout>
>()

const startDownloadTimer = (button: ButtonElement) => {
  clearTimeout(downloadTimers.get(button))
  downloadTimers.set(
    button,
    setTimeout(() => {
      if (isDownloadingButton(button)) setButtonTimeout(button)
    }, DOWNLOAD_TIMEOUT)
  )
}

const buttonClickHandler = (e: MouseEvent) => {
  e.stopImmediatePropagation()
  const target = e.target
  if (!(target instanceof Element)) return

  const button = target.closest<HTMLElement>('.harvester')
  if (!button || isDownloadingButton(button)) return

  setButtonDownloading(button)
  const { value: tweetInfo, error } =
    getTweetInfoFromArticleChildElement(button)
  if (error) {
    // eslint-disable-next-line no-console
    console.error(error)
    return setButtonError(button)
  }

  registerButton(tweetInfo.tweetId, button)
  startDownloadTimer(button)
  const postMsgError = getPortManager().postMessage(
    MessagePortName.ContentScript,
    DownloadMediaMessage.make(tweetInfo.mapBy(props => props))
  )
  if (postMsgError) setButtonError(button)
}

/**
 * Applies download events to every button of the tweet. A result (success,
 * error, downloaded) is never overwritten. `timeout` and `accepted` buttons
 * are still waiting, so a later reply or result resolves them.
 * See ./docs/button-state.md.
 */
export const initButtonListeners = (): void => {
  // History is saved before downloading, so this must not end a pending download.
  contentScriptBus.addEventListener('mh:download:has-downloaded', ev => {
    for (const button of getButtons(ev.detail.tweetId))
      if (isIdleButton(button)) setButtonDownloaded(button)
  })

  contentScriptBus.addEventListener('mh:download:is-accepted', ev => {
    for (const button of getButtons(ev.detail.tweetId)) {
      if (isAwaitingReplyButton(button)) setButtonAccepted(button)
      else if (isIdleButton(button)) setButtonDownloaded(button)
    }
  })

  contentScriptBus.addEventListener('mh:download:is-succeeded', ev => {
    for (const button of getButtons(ev.detail.tweetId)) {
      if (isAwaitingResultButton(button)) setButtonSuccess(button)
      else if (isIdleButton(button)) setButtonDownloaded(button)
    }
  })

  contentScriptBus.addEventListener('mh:download:is-failed', ev => {
    for (const button of getButtons(ev.detail.tweetId))
      if (isAwaitingResultButton(button)) setButtonError(button)
  })
}

export const makeButtonListener = <T extends ButtonElement>(button: T): T => {
  button.addEventListener('click', buttonClickHandler)
  return button
}

export const checkButtonStatus = <T extends ButtonElement>(button: T): T => {
  const { value: tweetInfo, error } =
    getTweetInfoFromArticleChildElement(button)
  if (error) return button

  registerButton(tweetInfo.tweetId, button)
  getPortManager().postMessage(
    MessagePortName.ContentScript,
    CheckDownloadHistoryMessage.make({ tweetId: tweetInfo.tweetId }),
    { dedupeMs: CHECK_HISTORY_DEDUPE_MS }
  )

  return button
}
