/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

export * from './messages'
export { defineMessage } from './defineMessage'
export type {
  InferMessage,
  MessageDefinition,
  WebExtMessage,
} from './defineMessage'
export { MessageDispatcher } from './dispatcher'
export type { MessageHandler } from './dispatcher'
export { sendExternalMessage } from './external'
export type { WebExtExternalMessage } from './external'
export { MessagePortName } from './port'
export type { BroadcastToContentScripts } from './port'
export { PortManager, getPortManager } from './portManager'
export type { IPortManager, PostOptions } from './portManager'
