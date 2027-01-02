// SPDX-License-Identifier: MPL-2.0
import {
  LocalExtensionStorageProxy,
  SessionExtensionStorageProxy,
  SyncExtensionStorageProxy,
} from '#infra/storageProxy'

export const syncWebExtStorage = new SyncExtensionStorageProxy()
export const localWebExtStorage = new LocalExtensionStorageProxy()
export const sessionWebExtStorage = new SessionExtensionStorageProxy()
