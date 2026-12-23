/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { WebExtMessage } from './defineMessage'

export const enum MessagePortName {
  /** Content scripts: receive download results and tx-id requests. */
  ContentScript = 'content-script',
  /** Extension pages (options, popup): only send, receive nothing. */
  ExtensionPage = 'extension-page',
}

/** Posts a message to every connected content script port. */
export type BroadcastToContentScripts = (message: WebExtMessage) => void
