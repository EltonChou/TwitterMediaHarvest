// SPDX-License-Identifier: MPL-2.0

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
