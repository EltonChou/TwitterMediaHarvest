/**
 * @jest-environment jsdom
 */
/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { contentScriptBus } from '#libs/contentScriptBus'
import { getPortManager } from '#libs/webExtMessage'
import type { IPortManager } from '#libs/webExtMessage/portManager'
import { toErrorResult, toSuccessResult } from '#utils/result'
import { generateTweetInfo } from '#utils/test/tweetInfo'
import { getTweetInfoFromArticleChildElement } from './article'
import {
  ButtonStatus,
  checkButtonStatus,
  getButtonRegistry,
  initButtonListeners,
  makeButtonListener,
  registerButton,
} from './button'

jest.mock('./article', () => ({
  getTweetInfoFromArticleChildElement: jest.fn(),
}))

const mockManager: IPortManager = {
  addMessageListener: jest.fn(),
  postMessage: jest.fn(),
  getPort: jest.fn(),
}

jest.mock('#libs/webExtMessage', () => ({
  CheckDownloadHistoryMessage: jest.fn().mockImplementation(p => p),
  DownloadTweetMediaMessage: jest.fn().mockImplementation(p => ({
    ...p,
    mapBy: jest.fn().mockReturnValue(p),
  })),
  MessagePortName: { ContentScript: 'content-script' },
  getPortManager: jest.fn(),
}))

jest.mocked(getPortManager).mockReturnValue(mockManager)

const mockGetTweetInfo = jest.mocked(getTweetInfoFromArticleChildElement)
const mockPostMessage = jest.mocked(mockManager.postMessage)

const makeButton = (...classes: string[]): HTMLElement => {
  const el = document.createElement('div')
  el.classList.add('harvester', ...classes)
  document.body.appendChild(el)
  return el
}

beforeEach(() => {
  jest.clearAllMocks()
  document.body.innerHTML = ''
})

afterEach(() => {
  jest.useRealTimers()
})

// ─── registry ────────────────────────────────────────────────────────────────

describe('registerButton / getButtonRegistry', () => {
  it('adds button to the registry under the correct tweetId', () => {
    const button = makeButton()
    registerButton('tweet-1', button)
    expect(getButtonRegistry().get('tweet-1')).toContain(button)
  })

  it('accumulates multiple buttons for the same tweetId', () => {
    const b1 = makeButton()
    const b2 = makeButton()
    registerButton('tweet-2', b1)
    registerButton('tweet-2', b2)
    const set = getButtonRegistry().get('tweet-2')!
    expect(set.size).toBe(2)
    expect(set).toContain(b1)
    expect(set).toContain(b2)
  })

  it('moves a reused button from its previous tweetId', () => {
    const button = makeButton()
    registerButton('tweet-moved-a', button)
    registerButton('tweet-moved-b', button)

    expect(getButtonRegistry().get('tweet-moved-a')).not.toContain(button)
    expect(getButtonRegistry().get('tweet-moved-b')).toContain(button)
  })

  it('returns the live registry map', () => {
    const button = makeButton()
    const registry = getButtonRegistry()
    registerButton('tweet-3', button)
    expect(registry.get('tweet-3')).toContain(button)
  })
})

// ─── checkButtonStatus ───────────────────────────────────────────────────────

describe('checkButtonStatus', () => {
  it('returns the button unchanged and does not send a message when tweet info parse fails', () => {
    const button = makeButton()
    mockGetTweetInfo.mockReturnValue(toErrorResult(new Error('parse error')))

    const result = checkButtonStatus(button)

    expect(result).toBe(button)
    expect(mockPostMessage).not.toHaveBeenCalled()
  })

  it('registers the button and sends CheckDownloadHistoryMessage when tweet info is valid', () => {
    const tweetInfo = generateTweetInfo()
    const button = makeButton()
    mockGetTweetInfo.mockReturnValue(toSuccessResult(tweetInfo))

    checkButtonStatus(button)

    expect(getButtonRegistry().get(tweetInfo.tweetId)).toContain(button)
    expect(mockPostMessage).toHaveBeenCalledTimes(1)
  })
})

// ─── initButtonListeners ─────────────────────────────────────────────────────

describe('initButtonListeners', () => {
  beforeAll(() => {
    initButtonListeners()
  })

  const dispatchDownloadEvent = (
    eventName: keyof MediaHarvest.ContentScriptEventMap,
    tweetId: string
  ) =>
    contentScriptBus.dispatchEvent(
      new CustomEvent(eventName, { detail: { tweetId } })
    )

  // One row per event × current state. `undefined` is an idle button.
  it.each(
    (
      [
        // history check: only an idle button changes
        {
          event: 'mh:download:has-downloaded',
          from: undefined,
          to: ButtonStatus.Downloaded,
        },
        {
          event: 'mh:download:has-downloaded',
          from: ButtonStatus.Downloading,
          to: ButtonStatus.Downloading,
        },
        {
          event: 'mh:download:has-downloaded',
          from: ButtonStatus.Success,
          to: ButtonStatus.Success,
        },
        {
          event: 'mh:download:has-downloaded',
          from: ButtonStatus.Error,
          to: ButtonStatus.Error,
        },
        {
          event: 'mh:download:has-downloaded',
          from: ButtonStatus.Downloaded,
          to: ButtonStatus.Downloaded,
        },
        // download completed
        {
          event: 'mh:download:is-completed',
          from: undefined,
          to: ButtonStatus.Downloaded,
        },
        {
          event: 'mh:download:is-completed',
          from: ButtonStatus.Downloading,
          to: ButtonStatus.Success,
        },
        {
          event: 'mh:download:is-completed',
          from: ButtonStatus.Success,
          to: ButtonStatus.Success,
        },
        {
          event: 'mh:download:is-completed',
          from: ButtonStatus.Error,
          to: ButtonStatus.Error,
        },
        {
          event: 'mh:download:is-completed',
          from: ButtonStatus.Downloaded,
          to: ButtonStatus.Downloaded,
        },
        // download failed, also after dispatch
        { event: 'mh:download:is-failed', from: undefined, to: undefined },
        {
          event: 'mh:download:is-failed',
          from: ButtonStatus.Downloading,
          to: ButtonStatus.Error,
        },
        {
          event: 'mh:download:is-failed',
          from: ButtonStatus.Success,
          to: ButtonStatus.Error,
        },
        {
          event: 'mh:download:is-failed',
          from: ButtonStatus.Error,
          to: ButtonStatus.Error,
        },
        {
          event: 'mh:download:is-failed',
          from: ButtonStatus.Downloaded,
          to: ButtonStatus.Downloaded,
        },
        // timed out: the download may still finish, so a late reply resolves it
        {
          event: 'mh:download:has-downloaded',
          from: ButtonStatus.Timeout,
          to: ButtonStatus.Timeout,
        },
        {
          event: 'mh:download:is-completed',
          from: ButtonStatus.Timeout,
          to: ButtonStatus.Success,
        },
        {
          event: 'mh:download:is-failed',
          from: ButtonStatus.Timeout,
          to: ButtonStatus.Error,
        },
      ] as const
    ).map(row => ({
      ...row,
      fromName: row.from ?? 'idle',
      toName: row.to ?? 'idle',
    }))
  )('$event moves $fromName to $toName', ({ event, from, to }) => {
    const tweetId = `${event}:${from ?? 'idle'}`
    const button = from ? makeButton(from) : makeButton()
    registerButton(tweetId, button)

    dispatchDownloadEvent(event, tweetId)

    expect([...button.classList]).toEqual(
      to ? ['harvester', to] : ['harvester']
    )
  })

  it('does not throw for an unknown tweetId', () => {
    expect(() =>
      dispatchDownloadEvent('mh:download:has-downloaded', 'unknown-id')
    ).not.toThrow()
  })

  it('drops buttons that were removed from the page', () => {
    const tweetId = 'tweet-removed'
    const kept = makeButton()
    const removed = makeButton()
    registerButton(tweetId, kept)
    registerButton(tweetId, removed)
    removed.remove()

    dispatchDownloadEvent('mh:download:has-downloaded', tweetId)

    expect(kept.classList).toContain(ButtonStatus.Downloaded)
    expect(removed.classList).not.toContain(ButtonStatus.Downloaded)
    expect(getButtonRegistry().get(tweetId)).toEqual(new Set([kept]))
  })
})

// ─── makeButtonListener / click handler ──────────────────────────────────────

describe('makeButtonListener / buttonClickHandler', () => {
  const clickButton = (button: HTMLElement) =>
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  it('returns the same button element', () => {
    const button = makeButton()
    expect(makeButtonListener(button)).toBe(button)
  })

  it('does not send a message when the button is already downloading', () => {
    const button = makeButton(ButtonStatus.Downloading)
    makeButtonListener(button)

    clickButton(button)

    expect(mockPostMessage).not.toHaveBeenCalled()
  })

  it('sets Error status and does not send a message when tweet info parse fails', () => {
    mockGetTweetInfo.mockReturnValue(toErrorResult(new Error('parse error')))
    const button = makeButton()
    makeButtonListener(button)

    clickButton(button)

    expect(button.classList).toContain(ButtonStatus.Error)
    expect(mockPostMessage).not.toHaveBeenCalled()
  })

  it('sets Downloading status and sends DownloadTweetMediaMessage on a valid click', () => {
    const tweetInfo = generateTweetInfo()
    mockGetTweetInfo.mockReturnValue(toSuccessResult(tweetInfo))
    const button = makeButton()
    makeButtonListener(button)

    clickButton(button)

    expect(button.classList).toContain(ButtonStatus.Downloading)
    expect(mockPostMessage).toHaveBeenCalledTimes(1)
  })

  it('registers the clicked button under its tweetId', () => {
    const tweetInfo = generateTweetInfo()
    mockGetTweetInfo.mockReturnValue(toSuccessResult(tweetInfo))
    const button = makeButton()
    makeButtonListener(button)

    clickButton(button)

    expect(getButtonRegistry().get(tweetInfo.tweetId)).toContain(button)
  })

  it('sets Timeout status when no download result arrives within 30s', () => {
    jest.useFakeTimers()
    mockGetTweetInfo.mockReturnValue(toSuccessResult(generateTweetInfo()))
    const button = makeButton()
    makeButtonListener(button)

    clickButton(button)
    jest.advanceTimersByTime(29_999)
    expect(button.classList).toContain(ButtonStatus.Downloading)

    jest.advanceTimersByTime(1)
    expect([...button.classList]).toEqual(['harvester', ButtonStatus.Timeout])
  })

  it('allows a retry after a timeout', () => {
    mockGetTweetInfo.mockReturnValue(toSuccessResult(generateTweetInfo()))
    const button = makeButton(ButtonStatus.Timeout)
    makeButtonListener(button)

    clickButton(button)

    expect([...button.classList]).toEqual([
      'harvester',
      ButtonStatus.Downloading,
    ])
    expect(mockPostMessage).toHaveBeenCalledTimes(1)
  })

  it('does not let an earlier click time out a later download', () => {
    jest.useFakeTimers()
    mockGetTweetInfo.mockReturnValue(toSuccessResult(generateTweetInfo()))
    const button = makeButton()
    makeButtonListener(button)

    clickButton(button)
    button.classList.replace(ButtonStatus.Downloading, ButtonStatus.Success)
    jest.advanceTimersByTime(10_000)
    clickButton(button)

    jest.advanceTimersByTime(20_000)
    expect(button.classList).toContain(ButtonStatus.Downloading)

    jest.advanceTimersByTime(10_000)
    expect(button.classList).toContain(ButtonStatus.Timeout)
  })

  it('sets Error status and allows another download when the port cannot post', () => {
    const tweetInfo = generateTweetInfo()
    mockGetTweetInfo.mockReturnValue(toSuccessResult(tweetInfo))
    mockPostMessage.mockReturnValueOnce(
      new Error('Attempting to use a disconnected port object')
    )
    const button = makeButton()
    makeButtonListener(button)

    clickButton(button)

    expect(button.classList).toContain(ButtonStatus.Error)
    expect(button.classList).not.toContain(ButtonStatus.Downloading)

    clickButton(button)

    expect(button.classList).toContain(ButtonStatus.Downloading)
    expect(mockPostMessage).toHaveBeenCalledTimes(2)
  })
})
