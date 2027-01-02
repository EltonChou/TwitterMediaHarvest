// SPDX-License-Identifier: MPL-2.0
import { WebExtStorageProxy } from '#libs/webExtStorage/base'
import type { LocalStorageSchema } from '#libs/webExtStorage/local/schema'
import type { SessionStorageSchema } from '#libs/webExtStorage/session/schema'
import type { SyncStorageSchema } from '#libs/webExtStorage/sync/schema'
import type { Storage } from 'webextension-polyfill'
import Browser from 'webextension-polyfill'

export class LocalExtensionStorageProxy extends WebExtStorageProxy<LocalStorageSchema> {
  constructor(storageArea?: Storage.StorageArea) {
    super(storageArea || Browser.storage.local)
  }
}

export class SessionExtensionStorageProxy extends WebExtStorageProxy<SessionStorageSchema> {
  constructor(storageArea?: Storage.StorageArea) {
    super(storageArea || Browser.storage.session)
  }
}

export class SyncExtensionStorageProxy extends WebExtStorageProxy<SyncStorageSchema> {
  constructor(storageArea?: Storage.StorageArea) {
    super(storageArea || Browser.storage.sync)
  }
}
