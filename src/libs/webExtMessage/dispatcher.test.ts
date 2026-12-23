/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { defineMessage } from './defineMessage'
import { MessageDispatcher } from './dispatcher'
import Joi from 'joi'

const PingMessage = defineMessage(
  'ping',
  Joi.object<{ id: string }, true>({ id: Joi.string().required() })
)
const PongMessage = defineMessage(
  'pong',
  Joi.object<{ id: string }, true>({ id: Joi.string().required() })
)

const ctx = { from: 'test' }

const setup = () => {
  const ping = jest.fn()
  const pong = jest.fn()
  const dispatcher = new MessageDispatcher<typeof ctx>()
    .on(PingMessage, ping)
    .on(PongMessage, pong)
  return { dispatcher, ping, pong }
}

it('passes a valid message and the context to its handler only', async () => {
  const { dispatcher, ping, pong } = setup()
  const message = PingMessage.make({ id: '1' })

  await dispatcher.dispatch(message, ctx)

  expect(ping).toHaveBeenCalledExactlyOnceWith(message, ctx)
  expect(pong).not.toHaveBeenCalled()
})

it.each([
  {
    name: 'a message without handler',
    value: { action: 'other', payload: {} },
  },
  { name: 'an invalid payload', value: { action: 'ping', payload: {} } },
  { name: 'a non-message', value: 'ping' },
])('ignores $name', async ({ value }) => {
  const { dispatcher, ping, pong } = setup()

  await dispatcher.dispatch(value, ctx)

  expect(ping).not.toHaveBeenCalled()
  expect(pong).not.toHaveBeenCalled()
})

it('logs instead of rejecting when a handler fails', async () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation()
  const error = new Error('boom')
  const dispatcher = new MessageDispatcher<typeof ctx>().on(PingMessage, () =>
    Promise.reject(error)
  )

  await expect(
    dispatcher.dispatch(PingMessage.make({ id: '1' }), ctx)
  ).resolves.toBeUndefined()
  expect(consoleError).toHaveBeenCalledWith(
    'Failed to handle message:',
    'ping',
    error
  )
  consoleError.mockRestore()
})

it('refuses a second handler for an action', () => {
  const dispatcher = new MessageDispatcher<typeof ctx>().on(
    PingMessage,
    jest.fn()
  )

  expect(() => dispatcher.on(PingMessage, jest.fn())).toThrow(
    'Message ping already has a handler'
  )
})
