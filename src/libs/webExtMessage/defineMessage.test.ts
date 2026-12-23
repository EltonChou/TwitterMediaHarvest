/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { actionOf, defineMessage } from './defineMessage'
import Joi from 'joi'

const PingMessage = defineMessage(
  'ping',
  Joi.object<{ id: string }, true>({ id: Joi.string().required() })
)

it('makes a plain JSON message', () => {
  expect(PingMessage.make({ id: '1' })).toEqual({
    action: 'ping',
    payload: { id: '1' },
  })
})

it('validates a message it made', () => {
  const message = PingMessage.make({ id: '1' })

  expect(PingMessage.validate(message)).toEqual({
    value: message,
    error: undefined,
  })
})

it.each([
  { name: 'another action', value: { action: 'pong', payload: { id: '1' } } },
  { name: 'a missing payload', value: { action: 'ping' } },
  { name: 'an invalid payload', value: { action: 'ping', payload: { id: 1 } } },
  {
    name: 'an unknown payload key',
    value: { action: 'ping', payload: { id: '1', extra: true } },
  },
  {
    name: 'an unknown envelope key',
    value: { action: 'ping', payload: { id: '1' }, isResponse: true },
  },
  { name: 'a string', value: 'ping' },
  { name: 'null', value: null },
])('rejects $name', ({ value }) => {
  const { value: message, error } = PingMessage.validate(value)

  expect(message).toBeUndefined()
  expect(error).toBeInstanceOf(Error)
})

it.each([
  { name: 'a message', value: { action: 'ping' }, expected: 'ping' },
  { name: 'a non-string action', value: { action: 1 }, expected: undefined },
  { name: 'an object without action', value: {}, expected: undefined },
  { name: 'null', value: null, expected: undefined },
  { name: 'a string', value: 'ping', expected: undefined },
])('reads the action of $name', ({ value, expected }) => {
  expect(actionOf(value)).toBe(expected)
})
