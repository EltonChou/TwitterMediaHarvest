// SPDX-License-Identifier: MPL-2.0

export const contentScriptBus: TypedEventTarget<MediaHarvest.ContentScriptEventMap> =
  new EventTarget()
