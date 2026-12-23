/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { topicLogger } from '#libs/loggers'
import {
  type MessageDefinition,
  type WebExtMessage,
  actionOf,
} from './defineMessage'

export type MessageHandler<Message, Context> = (
  message: Message,
  context: Context
) => void | Promise<void>

type Entry<Context> = (value: unknown, context: Context) => void | Promise<void>

const logger = topicLogger('messageDispatcher')

/**
 * Routes received JSON to one handler per action. Only the schema of the
 * matching definition runs, and only valid messages reach the handler.
 */
export class MessageDispatcher<Context = void> {
  private entries = new Map<string, Entry<Context>>()

  /**
   * Handles the definition's action. An action has one handler; fan out from
   * it (e.g. through an event bus) when more than one place cares.
   * @throws if the action already has a handler.
   */
  on<Action extends string, Payload extends LiteralObject>(
    definition: MessageDefinition<Action, Payload>,
    handler: MessageHandler<WebExtMessage<Action, Payload>, Context>
  ): this {
    if (this.entries.has(definition.action))
      throw new Error(`Message ${definition.action} already has a handler`)

    this.entries.set(definition.action, (value, context) => {
      const { value: message, error } = definition.validate(value)
      if (error) {
        if (__DEV__) logger.warn('invalid message', definition.action, error)
        return
      }
      return handler(message, context)
    })
    return this
  }

  async dispatch(value: unknown, context: Context): Promise<void> {
    const action = actionOf(value)
    const entry = action === undefined ? undefined : this.entries.get(action)
    if (!entry) {
      if (__DEV__) logger.debug('no handler', { action })
      return
    }

    try {
      await entry(value, context)
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to handle message:', action, error)
    }
  }
}
