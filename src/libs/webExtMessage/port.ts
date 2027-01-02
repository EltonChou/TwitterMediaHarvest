// SPDX-License-Identifier: MPL-2.0
import type { WebExtMessage } from './defineMessage'

export const enum MessagePortName {
  /** Content scripts: receive download results and tx-id requests. */
  ContentScript = 'content-script',
  /** Extension pages (options, popup): only send, receive nothing. */
  ExtensionPage = 'extension-page',
}

/** Posts a message to every connected content script port. */
export type BroadcastToContentScripts = (message: WebExtMessage) => void
