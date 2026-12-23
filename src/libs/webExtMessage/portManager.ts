/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { setDuration } from '#helpers/time'
import { topicLogger } from '#libs/loggers'
import { ensureError } from '#utils/error'
import type { MessageDefinition, WebExtMessage } from './defineMessage'
import { MessageDispatcher, type MessageHandler } from './dispatcher'
import { MessagePortName } from './port'
import type { Runtime } from 'webextension-polyfill'
import { runtime } from 'webextension-polyfill'

export type PostOptions = {
  /** Drops the message if an identical one was posted within this many ms. */
  dedupeMs?: number
}

type PortEntry = {
  port?: Runtime.Port
  dispatcher: MessageDispatcher
  dedupes: Map<string, ReturnType<typeof setTimeout>>
  lastSentAt?: Map<string, ReturnType<typeof setDuration>>
}

const trafficLogger = topicLogger('port-traffic')

/**
 * Owns long-lived ports for any port initiator (content scripts, popups,
 * options pages, etc.).
 *
 * Service workers may go idle and disconnect ports at any time. The manager
 * keeps the handlers per port name and (re)connects lazily on the next post,
 * so callers never hold a port themselves. Handlers only receive messages
 * while a port is connected.
 */
export interface IPortManager {
  /**
   * Handles a message received on the named port. Messages that do not
   * match the definition's schema are dropped.
   */
  on<Action extends string, Payload extends LiteralObject>(
    name: MessagePortName,
    definition: MessageDefinition<Action, Payload>,
    handler: MessageHandler<WebExtMessage<Action, Payload>, void>
  ): this
  /** Posts through the named port, connecting if needed. Never throws. */
  postMessage(
    name: MessagePortName,
    message: WebExtMessage,
    options?: PostOptions
  ): UnsafeTask
}

export class PortManager implements IPortManager {
  private entries = new Map<MessagePortName, PortEntry>()

  on<Action extends string, Payload extends LiteralObject>(
    name: MessagePortName,
    definition: MessageDefinition<Action, Payload>,
    handler: MessageHandler<WebExtMessage<Action, Payload>, void>
  ): this {
    this.getEntry(name).dispatcher.on(definition, handler)
    return this
  }

  postMessage(
    name: MessagePortName,
    message: WebExtMessage,
    options?: PostOptions
  ): UnsafeTask {
    const entry = this.getEntry(name)
    if (options?.dedupeMs !== undefined) {
      const key = `${message.action}:${JSON.stringify(message.payload)}`
      if (entry.dedupes.has(key)) {
        if (__DEV__) this.logTraffic(entry, name, message, 'deduped')
        return
      }
      entry.dedupes.set(
        key,
        setTimeout(() => entry.dedupes.delete(key), options.dedupeMs)
      )
    }

    if (__DEV__) this.logTraffic(entry, name, message, 'sent')
    try {
      const port = entry.port ?? this.connect(name, entry)
      port.postMessage(message)
    } catch (error) {
      return ensureError(error)
    }
  }

  private getEntry(name: MessagePortName): PortEntry {
    let entry = this.entries.get(name)
    if (!entry) {
      entry = {
        dispatcher: new MessageDispatcher(),
        dedupes: new Map(),
        lastSentAt: __DEV__ ? new Map() : undefined,
      }
      this.entries.set(name, entry)
    }
    return entry
  }

  private connect(name: MessagePortName, entry: PortEntry): Runtime.Port {
    const port = runtime.connect({ name })
    entry.port = port
    port.onMessage.addListener((message: unknown) =>
      entry.dispatcher.dispatch(message)
    )
    port.onDisconnect.addListener(() => {
      if (entry.port === port) entry.port = undefined
      for (const timer of entry.dedupes.values()) clearTimeout(timer)
      entry.dedupes.clear()
      entry.lastSentAt?.clear()
    })
    return port
  }

  private logTraffic(
    entry: PortEntry,
    name: MessagePortName,
    message: WebExtMessage,
    outcome: 'sent' | 'deduped'
  ): void {
    if (!entry.lastSentAt) return
    const lastTimer = entry.lastSentAt.get(message.action)
    const sinceLastMs = lastTimer ? lastTimer.end() : null
    if (outcome === 'sent') entry.lastSentAt.set(message.action, setDuration())
    trafficLogger.debug(outcome, {
      port: name,
      action: message.action,
      sinceLastMs,
    })
  }
}

export const getPortManager = (() => {
  let manager: IPortManager
  return () => (manager ||= new PortManager())
})()
