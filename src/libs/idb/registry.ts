// SPDX-License-Identifier: MPL-2.0
/**
 * The registry always store the latest version of db.
 */
import type { IDBVersion } from './base'

export const enum DBName {
  Download = 'download',
}

const DBRegistry: Map<DBName, IDBVersion> = new Map([])

export const registerDB = (name: DBName, version: IDBVersion) => {
  const latestVersion = DBRegistry.get(name)
  if (latestVersion === undefined || version >= latestVersion)
    DBRegistry.set(name, version)
}

export const getDBversion = (name: DBName): IDBVersion | undefined =>
  DBRegistry.get(name)
