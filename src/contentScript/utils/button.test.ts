/**
 * @jest-environment jsdom
 */
/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { contentScriptBus } from '#libs/contentScriptBus'
import {
  CheckDownloadHistoryMessage,
  DownloadMediaMessage,
  getPortManager,
} from '#libs/webExtMessage'
import type { IPortManager } from '#libs/webExtMessage/portManager'
import { toErrorResult, toSuccessResult } from '#utils/result'
import { generateTweetInfo } from '#utils/test/tweetInfo'
import { getTweetInfoFromArticleChildElement } from './article'
import {
  ButtonStatus,
  checkButtonStatus,
  getButtons,
  initButtonListeners,
  makeButtonListener,
  registerButton,
} from './button'

jest.mock('./article', () => ({
  getTweetInfoFromArticleChildElement: jest.fn(),
}))

const mockManager: IPortManager = {
  on: jest.fn(),
  postMessage: jest.fn(),
}

jest.mock('#libs/webExtMessage', () => ({
  ...jest.requireActual('#libs/webExtMessage'),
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

// ─── registration ────────────────────────────────────────────────────────────

describe('registerButton / getButtons', () => {
  it('finds a button by its tweetId', () => {
    const button = makeButton()
    registerButton('tweet-1', button)
    expect(getButtons('tweet-1')).toEqual([button])
  })

  it('finds every button of the same tweetId', () => {
    const b1 = makeButton()
    const b2 = makeButton()
    registerButton('tweet-2', b1)
    registerButton('tweet-2', b2)
    expect(getButtons('tweet-2')).toEqual([b1, b2])
  })

  it('moves a reused button from its previous tweetId', () => {
    const button = makeButton()
    registerButton('tweet-moved-a', button)
    registerButton('tweet-moved-b', button)

    expect(getButtons('tweet-moved-a')).toEqual([])
    expect(getButtons('tweet-moved-b')).toEqual([button])
  })

  it('does not find a button whose tweet was removed from the page', () => {
    const article = document.createElement('article')
    document.body.appendChild(article)
    const button = makeButton()
    article.appendChild(button)
    registerButton('tweet-unmounted', button)

    article.remove()

    expect(getButtons('tweet-unmounted')).toEqual([])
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

  it('registers the button and sends a deduped history check when tweet info is valid', () => {
    const tweetInfo = generateTweetInfo()
    const button = makeButton()
    mockGetTweetInfo.mockReturnValue(toSuccessResult(tweetInfo))

    checkButtonStatus(button)

    expect(getButtons(tweetInfo.tweetId)).toEqual([button])
    expect(mockPostMessage).toHaveBeenCalledExactlyOnceWith(
      'content-script',
      CheckDownloadHistoryMessage.make({ tweetId: tweetInfo.tweetId }),
      { dedupeMs: expect.any(Number) }
    )
  })

  const statuses = [
    ButtonStatus.Downloading,
    ButtonStatus.Timeout,
    ButtonStatus.Accepted,
    ButtonStatus.Success,
    ButtonStatus.Error,
    ButtonStatus.Downloaded,
  ]

  it.each(statuses)(
    'resets %s when a reused button moves to another tweet',
    status => {
      const button = makeButton(status)
      registerButton('previous-tweet', button)
      mockGetTweetInfo.mockReturnValue(toSuccessResult(generateTweetInfo()))

      checkButtonStatus(button)

      expect([...button.classList]).toEqual(['harvester'])
    }
  )

  it.each(statuses)('keeps %s when the tweet is unchanged', status => {
    const tweetInfo = generateTweetInfo()
    const button = makeButton(status)
    registerButton(tweetInfo.tweetId, button)
    mockGetTweetInfo.mockReturnValue(toSuccessResult(tweetInfo))

    checkButtonStatus(button)

    expect([...button.classList]).toEqual(['harvester', status])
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

  // Same layout as the rules table in ./docs/button-state.md.
  // `undefined` is an idle button.
  const states = [
    undefined,
    ButtonStatus.Downloading,
    ButtonStatus.Timeout,
    ButtonStatus.Accepted,
    ButtonStatus.Success,
    ButtonStatus.Error,
    ButtonStatus.Downloaded,
  ] as const

  const nextStates: Record<
    keyof MediaHarvest.ContentScriptEventMap,
    readonly (ButtonStatus | undefined)[]
  > = {
    // history check: only an idle button changes
    'mh:download:has-downloaded': [
      ButtonStatus.Downloaded,
      ButtonStatus.Downloading,
      ButtonStatus.Timeout,
      ButtonStatus.Accepted,
      ButtonStatus.Success,
      ButtonStatus.Error,
      ButtonStatus.Downloaded,
    ],
    // download reply ok: the files were dispatched
    'mh:download:is-accepted': [
      ButtonStatus.Downloaded,
      ButtonStatus.Accepted,
      ButtonStatus.Accepted,
      ButtonStatus.Accepted,
      ButtonStatus.Success,
      ButtonStatus.Error,
      ButtonStatus.Downloaded,
    ],
    // every file of the tweet finished
    'mh:download:is-succeeded': [
      ButtonStatus.Downloaded,
      ButtonStatus.Success,
      ButtonStatus.Success,
      ButtonStatus.Success,
      ButtonStatus.Success,
      ButtonStatus.Error,
      ButtonStatus.Downloaded,
    ],
    // download reply error, or a file failed after dispatch
    'mh:download:is-failed': [
      undefined,
      ButtonStatus.Error,
      ButtonStatus.Error,
      ButtonStatus.Error,
      ButtonStatus.Success,
      ButtonStatus.Error,
      ButtonStatus.Downloaded,
    ],
  }

  it.each(
    (
      Object.keys(nextStates) as (keyof MediaHarvest.ContentScriptEventMap)[]
    ).flatMap(event =>
      states.map((from, i) => ({
        event,
        from,
        to: nextStates[event][i],
        fromName: from ?? 'idle',
        toName: nextStates[event][i] ?? 'idle',
      }))
    )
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

  it('ignores buttons that were removed from the page', () => {
    const tweetId = 'tweet-removed'
    const kept = makeButton()
    const removed = makeButton()
    registerButton(tweetId, kept)
    registerButton(tweetId, removed)
    removed.remove()

    dispatchDownloadEvent('mh:download:has-downloaded', tweetId)

    expect(kept.classList).toContain(ButtonStatus.Downloaded)
    expect(removed.classList).not.toContain(ButtonStatus.Downloaded)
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

  it('sets Downloading status and sends a download message on a valid click', () => {
    const tweetInfo = generateTweetInfo()
    mockGetTweetInfo.mockReturnValue(toSuccessResult(tweetInfo))
    const button = makeButton()
    makeButtonListener(button)

    clickButton(button)

    expect(button.classList).toContain(ButtonStatus.Downloading)
    expect(mockPostMessage).toHaveBeenCalledExactlyOnceWith(
      'content-script',
      DownloadMediaMessage.make(tweetInfo.mapBy(props => props))
    )
  })

  it('registers the clicked button under its tweetId', () => {
    const tweetInfo = generateTweetInfo()
    mockGetTweetInfo.mockReturnValue(toSuccessResult(tweetInfo))
    const button = makeButton()
    makeButtonListener(button)

    clickButton(button)

    expect(getButtons(tweetInfo.tweetId)).toEqual([button])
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

  it('does not time out an accepted download', () => {
    jest.useFakeTimers()
    mockGetTweetInfo.mockReturnValue(toSuccessResult(generateTweetInfo()))
    const button = makeButton()
    makeButtonListener(button)

    clickButton(button)
    button.classList.replace(ButtonStatus.Downloading, ButtonStatus.Accepted)
    jest.advanceTimersByTime(30_000)

    expect([...button.classList]).toEqual(['harvester', ButtonStatus.Accepted])
  })

  it('allows a retry of an accepted download', () => {
    mockGetTweetInfo.mockReturnValue(toSuccessResult(generateTweetInfo()))
    const button = makeButton(ButtonStatus.Accepted)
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
