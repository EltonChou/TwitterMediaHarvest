/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { getAria2ExtId } from '#utils/runtime'
import { sendExternalMessage } from './external'
import { Aria2DownloadMessage } from './messages'
import { runtime } from 'webextension-polyfill'

jest.mock('webextension-polyfill', () => ({
  runtime: { sendMessage: jest.fn() },
}))

const message = Aria2DownloadMessage.make({
  url: 'https://x.com/a.jpg',
  filename: 'a.jpg',
  referrer: 'r',
})

afterEach(() => jest.resetAllMocks())

it('sends the bare payload to the aria2 extension', async () => {
  const error = await sendExternalMessage(message)

  expect(error).toBeUndefined()
  expect(runtime.sendMessage).toHaveBeenCalledWith(
    getAria2ExtId(),
    message.payload
  )
})

it('returns the error when sending fails', async () => {
  const sendError = new Error('Could not establish connection')
  jest.mocked(runtime.sendMessage).mockRejectedValue(sendError)

  await expect(sendExternalMessage(message)).resolves.toBe(sendError)
})
