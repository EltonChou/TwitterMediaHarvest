/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import {
  WebExtAction,
  WebExtMessageErrorResponse,
  WebExtMessageObject,
} from '#libs/webExtMessage'
import { ensureError } from '#utils/error'
import Joi from 'joi'
import type { Runtime } from 'webextension-polyfill'

export interface MessageContext {
  message: unknown
  sender: Runtime.MessageSender
  response: (resp: unknown) => void
}

export interface WebExtMessageRouter {
  handle(ctx: MessageContext): void
  route: (action: WebExtAction, handler: MessageContextHandler) => this
}

export type MessageContextHandler = (ctx: MessageContext) => Promise<void>

const messageSchema: Joi.ObjectSchema<WebExtMessageObject<WebExtAction>> =
  Joi.object({
    action: Joi.string().required(),
  }).unknown(true)

export const makeErrorResponse = (
  reason: string
): WebExtMessageErrorResponse => ({
  status: 'error',
  reason,
})

export class MessageRouter implements WebExtMessageRouter {
  private routeMap: Map<WebExtAction, MessageContextHandler>

  constructor() {
    this.routeMap = new Map()
  }

  private getHandlerByAction(action: WebExtAction) {
    return this.routeMap.get(action)
  }

  async handle(ctx: MessageContext): Promise<void> {
    const { value, error } = messageSchema.validate(ctx.message)
    if (error) return ctx.response(makeErrorResponse('Invalid message.'))

    // eslint-disable-next-line no-console
    if (__DEV__) console.debug('Received runtime message: ' + value.action)
    const handler = this.getHandlerByAction(value.action)

    try {
      if (handler) await handler(ctx)
      else
        ctx.response(
          makeErrorResponse('Invalid action' + `(action: ${value.action})`)
        )
    } catch (error) {
      /* eslint-disable no-console */
      console.groupCollapsed('Failed to handle action:', value.action)
      console.error(error, ctx)
      console.groupEnd()
      /* eslint-enable no-console */
      ctx.response(
        makeErrorResponse(
          new Error(`Failed to handle action (${value.action}).`, {
            cause: ensureError(error),
          }).message
        )
      )
    }
  }

  route(action: WebExtAction, handler: MessageContextHandler): this {
    this.routeMap.set(action, handler)
    return this
  }
}

export const getMessageRouter = (() => {
  let router: MessageRouter
  return () => (router ||= new MessageRouter())
})()
