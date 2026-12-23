/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { topicLogger } from '#libs/loggers'
import type { WebExtMessage } from '#libs/webExtMessage'
import { MessagePortName } from '#libs/webExtMessage/port'
import type { Runtime } from 'webextension-polyfill'

export interface IPortRegistry {
  register(port: Runtime.Port): void
  getPorts(name: MessagePortName): ReadonlySet<Runtime.Port>
  /** Posts to every connected port of the name; a failing port is skipped. */
  broadcast(name: MessagePortName, message: WebExtMessage): void
}

const logger = topicLogger('portRegistry')

export class PortRegistry implements IPortRegistry {
  private portMap: Map<MessagePortName, Set<Runtime.Port>>

  constructor() {
    this.portMap = new Map()
  }

  register(port: Runtime.Port): void {
    const name = port.name as MessagePortName
    if (!this.portMap.has(name)) {
      this.portMap.set(name, new Set())
    }
    const ports = this.portMap.get(name)!
    ports.add(port)

    port.onDisconnect.addListener(() => {
      ports.delete(port)
    })
  }

  getPorts(name: MessagePortName): ReadonlySet<Runtime.Port> {
    return this.portMap.get(name) ?? new Set()
  }

  broadcast(name: MessagePortName, message: WebExtMessage): void {
    for (const port of this.getPorts(name)) {
      try {
        port.postMessage(message)
      } catch (error) {
        logger.warn('failed to post', message.action, error)
      }
    }
  }
}

export const getPortRegistry = (() => {
  let registry: IPortRegistry
  return () => (registry ||= new PortRegistry())
})()
