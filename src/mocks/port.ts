/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { MessagePortName } from '#libs/webExtMessage/port'
import type { Runtime } from 'webextension-polyfill'

export type MockPort = Runtime.Port & {
  postMessage: jest.Mock
  onMessage: Runtime.Port['onMessage'] & {
    /** Delivers a message to the listeners, as if the other end posted it. */
    _trigger: (message: unknown) => Promise<void>
  }
  onDisconnect: Runtime.Port['onDisconnect'] & { _trigger: () => void }
}

export const makeMockPort = (
  name: MessagePortName,
  sender: Runtime.MessageSender = {}
): MockPort => {
  const messageListeners: ((message: unknown) => unknown)[] = []
  const disconnectListeners: (() => void)[] = []
  return {
    name,
    sender,
    disconnect: jest.fn(),
    postMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn((listener: (message: unknown) => unknown) =>
        messageListeners.push(listener)
      ),
      removeListener: jest.fn(),
      hasListener: jest.fn(),
      _trigger: async (message: unknown) => {
        await Promise.all(messageListeners.map(l => l(message)))
      },
    },
    onDisconnect: {
      addListener: (listener: () => void) => disconnectListeners.push(listener),
      removeListener: jest.fn(),
      hasListener: jest.fn(),
      _trigger: () => disconnectListeners.forEach(l => l()),
    },
  } as unknown as MockPort
}
