// SPDX-License-Identifier: MPL-2.0
import type { DomainEventHandler } from '#domain/eventPublisher'
import { runtime, tabs } from 'webextension-polyfill'

export const openDiagnosticsPageInNewTab: DomainEventHandler<
  IDomainEvent
> = async _event => {
  await tabs.create({
    url: runtime.getURL('index.html#diagnostics'),
  })
}
