// SPDX-License-Identifier: MPL-2.0
import { DomainEvent } from './base'

export default class ClientWasSynced extends DomainEvent {
  constructor() {
    super('client:synced')
  }
}
