/**
 * @jest-environment jsdom
 */
import { ButtonStatus, makeButtonListener } from './button'
import { waitFor } from '@testing-library/dom'
import { runtime } from 'webextension-polyfill'

afterEach(() => {
  jest.restoreAllMocks()
  document.body.innerHTML = ''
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
