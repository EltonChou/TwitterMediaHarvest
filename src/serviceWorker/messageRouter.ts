/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import {
  type BroadcastToContentScripts,
  type MessageDefinition,
  MessageDispatcher,
  type MessageHandler,
  type WebExtMessage,
} from '#libs/webExtMessage'
import { MessagePortName } from '#libs/webExtMessage/port'
import { getPortRegistry } from './portRegistry'
import type { Runtime } from 'webextension-polyfill'

export type RouteContext = {
  /** The port the message came through. */
  port: Runtime.Port
  broadcast: BroadcastToContentScripts
}

export type RouteHandler<Message> = MessageHandler<Message, RouteContext>

/** Routes messages received through ports to one handler per action. */
export class MessageRouter {
  private dispatcher = new MessageDispatcher<RouteContext>()

  constructor(private readonly broadcast: BroadcastToContentScripts) {}

  route<Action extends string, Payload extends LiteralObject>(
    definition: MessageDefinition<Action, Payload>,
    handler: RouteHandler<WebExtMessage<Action, Payload>>
  ): this {
    this.dispatcher.on(definition, handler)
    return this
  }

  handle(message: unknown, port: Runtime.Port): Promise<void> {
    return this.dispatcher.dispatch(message, {
      port,
      broadcast: this.broadcast,
    })
  }
}

export const getMessageRouter = (() => {
  let router: MessageRouter
  return () =>
    (router ||= new MessageRouter(message =>
      getPortRegistry().broadcast(MessagePortName.ContentScript, message)
    ))
})()
