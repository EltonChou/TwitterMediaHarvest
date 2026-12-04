/**
 * @jest-environment jsdom
 */
import { makeButtonListener } from './button'
import { waitFor } from '@testing-library/dom'
import { runtime } from 'webextension-polyfill'

afterEach(() => {
  jest.restoreAllMocks()
  document.body.innerHTML = ''
})

it.each(['disconnected message channel', 'missing response'])(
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
    if (failure === 'disconnected message channel')
      send.mockRejectedValueOnce(new Error('The message port closed.'))
    else send.mockResolvedValueOnce(undefined)
    send.mockResolvedValueOnce({ status: 'ok' })

    button.click()
    expect(button).toHaveClass('downloading')
    await waitFor(() => expect(button).toHaveClass('error'))
    expect(button).not.toHaveClass('downloading')

    button.click()
    await waitFor(() => expect(button).toHaveClass('success'))
    expect(send).toHaveBeenCalledTimes(2)
  }
)
