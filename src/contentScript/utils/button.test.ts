/**
 * @jest-environment jsdom
 */
import {
  ButtonStatus,
  checkButtonStatus,
  makeButtonListener,
  recheckButtonStatus,
} from './button'
import { waitFor } from '@testing-library/dom'
import { runtime } from 'webextension-polyfill'

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
  document.body.innerHTML = ''
})

const renderArticle = () => {
  document.body.innerHTML = `
    <article data-harvest-article>
      <div data-testid="User-Name">
        <a href="/alice/status/123"><time></time></a>
      </div>
      <button class="harvester">Download</button>
    </article>
  `
  return document.querySelector('button')!
}

const flushPromises = () => new Promise(process.nextTick)

describe('checkButtonStatus', () => {
  it.each([
    { from: ButtonStatus.Success, isExist: true },
    { from: ButtonStatus.Success, isExist: false },
    { from: ButtonStatus.Error, isExist: true },
    { from: ButtonStatus.Error, isExist: false },
    { from: ButtonStatus.Downloaded, isExist: false },
  ])(
    'keeps $from set while the check was in flight when isExist=$isExist',
    async ({ from, isExist }) => {
      const button = renderArticle()
      jest
        .spyOn(runtime, 'sendMessage')
        .mockResolvedValueOnce({ status: 'ok', payload: { isExist } })

      checkButtonStatus(button)
      button.classList.add(from)
      await flushPromises()

      expect(button).toHaveClass(from)
      expect(button.classList).toHaveLength(2)
    }
  )

  it.each([
    { name: 'downloaded', isExist: true, to: ButtonStatus.Downloaded },
    { name: 'idle', isExist: false, to: undefined },
  ])(
    'moves idle to $name when history isExist=$isExist',
    async ({ isExist, to }) => {
      const button = renderArticle()
      jest
        .spyOn(runtime, 'sendMessage')
        .mockResolvedValueOnce({ status: 'ok', payload: { isExist } })

      checkButtonStatus(button)
      await flushPromises()

      expect([...button.classList]).toEqual(
        to ? ['harvester', to] : ['harvester']
      )
    }
  )

  it.each([
    ButtonStatus.Downloading,
    ButtonStatus.Success,
    ButtonStatus.Error,
    ButtonStatus.Downloaded,
  ])('skips the history request while the button is %s', status => {
    const button = renderArticle()
    button.classList.add(status)
    const send = jest.spyOn(runtime, 'sendMessage').mockClear()

    checkButtonStatus(button)

    expect(send).not.toHaveBeenCalled()
    expect(button).toHaveClass(status)
  })

  it('swallows a rejected history check', async () => {
    const button = renderArticle()
    jest
      .spyOn(runtime, 'sendMessage')
      .mockRejectedValueOnce(new Error('The message port closed.'))
    const onUnhandled = jest.fn()
    process.on('unhandledRejection', onUnhandled)

    checkButtonStatus(button)
    await flushPromises()
    await flushPromises()

    process.off('unhandledRejection', onUnhandled)
    expect(onUnhandled).not.toHaveBeenCalled()
    expect([...button.classList]).toEqual(['harvester'])
  })
})

describe('recheckButtonStatus', () => {
  it.each([
    { from: ButtonStatus.Success },
    { from: ButtonStatus.Error },
    { from: ButtonStatus.Downloaded },
  ])(
    'drops the previous $from when history has no record',
    async ({ from }) => {
      const button = renderArticle()
      button.classList.add(from)
      jest
        .spyOn(runtime, 'sendMessage')
        .mockResolvedValueOnce({ status: 'ok', payload: { isExist: false } })

      recheckButtonStatus(button)
      await flushPromises()

      expect([...button.classList]).toEqual(['harvester'])
    }
  )

  it('keeps a pending download', () => {
    const button = renderArticle()
    button.classList.add(ButtonStatus.Downloading)
    const send = jest.spyOn(runtime, 'sendMessage').mockClear()

    recheckButtonStatus(button)

    expect(send).not.toHaveBeenCalled()
    expect(button).toHaveClass(ButtonStatus.Downloading)
  })
})

it('turns to error when the download request times out after 30s', async () => {
  jest.useFakeTimers()
  const button = makeButtonListener(renderArticle())
  jest.spyOn(runtime, 'sendMessage').mockReturnValueOnce(new Promise(() => {}))

  button.click()
  await jest.advanceTimersByTimeAsync(29_999)
  expect(button).toHaveClass(ButtonStatus.Downloading)

  await jest.advanceTimersByTimeAsync(1)
  expect(button).toHaveClass(ButtonStatus.Error)
  expect(button).not.toHaveClass(ButtonStatus.Downloading)
})

const enum RejectReason {
  Disconnected = 'disconnected message channel',
  MissingResp = 'missing response',
}

it.each([RejectReason.Disconnected, RejectReason.MissingResp])(
  'allows another download after a %s',
  async failure => {
    document.body.innerHTML = `
      <article data-harvest-article>
        <div data-testid="User-Name">
          <a href="/alice/status/123"><time></time></a>
        </div>
        <button class="harvester">Download</button>
      </article>
    `
    const button = makeButtonListener(document.querySelector('button')!)
    const send = jest.spyOn(runtime, 'sendMessage').mockClear()
    if (failure === RejectReason.Disconnected)
      send.mockRejectedValueOnce(new Error('The message port closed.'))
    else send.mockResolvedValueOnce(undefined)
    send.mockResolvedValueOnce({ status: 'ok' })

    button.click()
    expect(button).toHaveClass(ButtonStatus.Downloading)
    await waitFor(() => expect(button).toHaveClass(ButtonStatus.Error))
    expect(button).not.toHaveClass(ButtonStatus.Downloading)

    button.click()
    await waitFor(() => expect(button).toHaveClass(ButtonStatus.Success))
    expect(send).toHaveBeenCalledTimes(2)
  }
)
