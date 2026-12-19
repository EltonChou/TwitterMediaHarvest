/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { topicLogger } from '#libs/loggers'
import {
  WebExtAction,
  WebExtMessageObject,
  makeErrorResponse,
} from '#libs/webExtMessage'
import { MessagePortName } from '#libs/webExtMessage/port'
import { getPortRegistry } from './portRegistry'
import Joi from 'joi'
import type { Runtime } from 'webextension-polyfill'

export interface MessageContext {
  message: unknown
  sender: Runtime.MessageSender
  response: (resp: unknown) => void
  port?: Runtime.Port
}

export interface WebExtMessageRouter {
  handle(ctx: MessageContext): void
  route: (
    action: WebExtAction,
    handler: MessageContextHandler,
    options?: RouteOptions
  ) => this
}

export type MessageContextHandler = (ctx: MessageContext) => Promise<void>

export type RouteOptions = {
  broadcast: MessagePortName
}

type RouteEntry = {
  handler: MessageContextHandler
  options?: RouteOptions
}

const logger = topicLogger('messageRouter')

const messageSchema: Joi.ObjectSchema<WebExtMessageObject<WebExtAction>> =
  Joi.object({
    action: Joi.string().required(),
  }).unknown(true)

export class MessageRouter implements WebExtMessageRouter {
  private routeMap: Map<WebExtAction, RouteEntry>

  constructor() {
    this.routeMap = new Map()
  }

  private getEntryByAction(action: WebExtAction) {
    return this.routeMap.get(action)
  }

  async handle(ctx: MessageContext): Promise<void> {
    const { value, error } = messageSchema.validate(ctx.message)
    if (error) return ctx.response(makeErrorResponse('Invalid message.'))

    if (__DEV__)
      logger.debug('received message', {
        action: value.action,
        via: ctx.port ? 'port' : 'runtime',
      })

    const entry = this.getEntryByAction(value.action)

    if (!entry) {
      if (__DEV__)
        logger.debug('no handler for action', {
          action: value.action,
        })
      return ctx.response(makeErrorResponse(`Invalid action: ${value.action}`))
    }

    const resolvedCtx = entry.options?.broadcast
      ? {
          ...ctx,
          response: (resp: unknown) => {
            for (const p of getPortRegistry().getPorts(
              entry.options!.broadcast
            )) {
              p.postMessage(resp)
            }
          },
        }
      : ctx

    try {
      await entry.handler(resolvedCtx)
    } catch (error) {
      /* eslint-disable no-console */
      console.groupCollapsed('Failed to handle action:', value.action)
      console.error(error, ctx)
      console.groupEnd()
      /* eslint-enable no-console */
      // Only the requester needs to know, so bypass the broadcast.
      ctx.response(
        makeErrorResponse(`Failed to handle action: ${value.action}.`)
      )
    }
  }

  async handlePortMessage({
    message,
    port,
  }: {
    message: unknown
    port: Runtime.Port
  }): Promise<void> {
    const sender: Runtime.MessageSender = port.sender ?? {}

    return this.handle({
      message,
      sender,
      response: resp => port.postMessage(resp),
      port,
    })
  }

  route(
    action: WebExtAction,
    handler: MessageContextHandler,
    options?: RouteOptions
  ): this {
    this.routeMap.set(action, { handler, options })
    return this
  }
}

export const getMessageRouter = (() => {
  let router: MessageRouter
  return () => (router ||= new MessageRouter())
})()
