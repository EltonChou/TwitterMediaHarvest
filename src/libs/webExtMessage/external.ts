/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { ensureError } from '#utils/error'
import { getAria2ExtId } from '#utils/runtime'
import { WebExtExternalAction } from './messages/action'
import type { Aria2DownloadMessage } from './messages/aria2Download'
import { runtime } from 'webextension-polyfill'

/** Every message this extension sends to another extension. */
export type WebExtExternalMessage = Aria2DownloadMessage

/**
 * Sends a one-shot message to another extension in the wire format that
 * extension expects. Any reply is ignored.
 */
export const sendExternalMessage = async (
  message: WebExtExternalMessage
): Promise<UnsafeTask> => {
  switch (message.action) {
    case WebExtExternalAction.Aria2Download:
      return send(getAria2ExtId(), message.payload)
    default: {
      // A new external message needs a case: its target and wire format.
      const unhandled: never = message.action
      return new Error(`Unknown external message: ${unhandled}`)
    }
  }
}

const send = async (
  extensionId: string,
  body: unknown
): Promise<UnsafeTask> => {
  try {
    await runtime.sendMessage(extensionId, body)
  } catch (error) {
    return ensureError(error)
  }
}
